"""Authentication routes: signup, login, 1-click demo login, logout, and profile."""

from __future__ import annotations

import hashlib
import secrets
import uuid
from datetime import datetime, timedelta, timezone
from urllib.parse import urlencode

from fastapi import APIRouter, Depends, HTTPException, status

from app.auth import (
    create_user_session_token,
    ensure_demo_user,
    get_current_auth,
    get_current_user,
    hash_password,
    sanitize_user,
    send_password_reset_email,
    verify_password,
)
from app.config import settings
from app.database import (
    consume_password_reset_and_update_password,
    count_user_jobs,
    create_password_reset_token,
    create_user,
    get_user_by_email,
    get_valid_password_reset_by_hash,
    has_recent_password_reset,
    revoke_session,
    save_analysis_job,
    update_user_last_login,
)
from app.ml import get_analyzer
from app.schemas import (
    AuthResponse,
    EmailStatusResponse,
    ForgotPasswordRequest,
    ForgotPasswordResponse,
    LoginRequest,
    ResetPasswordRequest,
    ResetPasswordResponse,
    LogoutResponse,
    SignupRequest,
    UserResponse,
)
from app.scraper import scrape_product_reviews, scrape_social_posts

router = APIRouter(prefix="/api/auth", tags=["auth"])


def seed_demo_jobs_if_empty(demo_user_id: str) -> None:
    """Populate rich initial dashboard reports for the Demo Analyst sandbox."""
    if count_user_jobs(demo_user_id) > 0:
        return

    analyzer = get_analyzer()
    seeds = [
        (
            "product_url",
            "https://www.apple.com/shop/buy-iphone/iphone-16-pro",
            "fallback_demo",
            scrape_product_reviews(
                "https://www.apple.com/shop/buy-iphone/iphone-16-pro",
                max_items=24,
                use_demo_fallback=True,
            )[0],
        ),
        (
            "social_query",
            "#AIJobs (reddit)",
            "fallback_demo",
            scrape_social_posts(
                "#AIJobs",
                platform="reddit",
                max_items=24,
                use_demo_fallback=True,
            )[0],
        ),
    ]

    for source_type, source_label, scrape_mode, raw_items in seeds:
        if not raw_items:
            continue
        analytics = analyzer.analyze_batch(raw_items)
        kpis = analytics["kpis"]
        if kpis["total_items"] == 0:
            continue
        save_analysis_job(
            {
                "id": str(uuid.uuid4()),
                "user_id": demo_user_id,
                "source_type": source_type,
                "source_label": source_label,
                "scrape_mode": scrape_mode,
                "total_items": kpis["total_items"],
                "positive_count": kpis["positive_count"],
                "neutral_count": kpis["neutral_count"],
                "negative_count": kpis["negative_count"],
                "avg_compound": kpis["avg_compound"],
                "net_sentiment_score": kpis["net_sentiment_score"],
                "model_used": "hybrid_vader_sklearn",
                "created_at": datetime.now(timezone.utc).isoformat(),
            },
            analytics["items"],
        )


@router.post("/signup", response_model=AuthResponse, status_code=status.HTTP_201_CREATED)
def signup(payload: SignupRequest) -> AuthResponse:
    """Register a new EchoSight user account and return a signed JWT session."""
    if get_user_by_email(payload.email) is not None:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="An account with this email already exists. Please log in instead.",
        )

    try:
        user = create_user(
            user_id=str(uuid.uuid4()),
            full_name=payload.full_name,
            email=payload.email,
            password_hash=hash_password(payload.password),
            role="user",
        )
    except Exception as exc:
        if exc.__class__.__name__ in {"IntegrityError", "UniqueViolation"}:
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail="An account with this email already exists. Please log in instead.",
            ) from exc
        raise
    user["last_login_at"] = update_user_last_login(user["id"])
    token, expires_at = create_user_session_token(user)
    return AuthResponse(
        access_token=token,
        expires_at=expires_at,
        user=UserResponse(**sanitize_user(user)),
    )


@router.post("/login", response_model=AuthResponse)
def login(payload: LoginRequest) -> AuthResponse:
    """Authenticate an existing user by email/password and create a JWT session."""
    user = get_user_by_email(payload.email)
    if user is None or not verify_password(payload.password, user["password_hash"]):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid email or password.",
            headers={"WWW-Authenticate": "Bearer"},
        )
    if not user.get("is_active", 1):
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="This account has been deactivated.",
        )

    user["last_login_at"] = update_user_last_login(user["id"])
    token, expires_at = create_user_session_token(user)
    return AuthResponse(
        access_token=token,
        expires_at=expires_at,
        user=UserResponse(**sanitize_user(user)),
    )


@router.post("/demo", response_model=AuthResponse)
def demo_login() -> AuthResponse:
    """1-click sandbox login as Demo Analyst with pre-seeded sample analytics."""
    user = ensure_demo_user()
    seed_demo_jobs_if_empty(user["id"])
    user["last_login_at"] = update_user_last_login(user["id"])
    token, expires_at = create_user_session_token(user)
    return AuthResponse(
        access_token=token,
        expires_at=expires_at,
        user=UserResponse(**sanitize_user(user)),
    )


@router.post("/logout", response_model=LogoutResponse)
def logout(
    auth_tuple: tuple[dict, str] = Depends(get_current_auth),
) -> LogoutResponse:
    """Revoke the active JWT session token server-side in SQLite."""
    _, jti = auth_tuple
    revoke_session(jti)
    return LogoutResponse(logged_out=True, message="Signed out successfully.")


@router.get("/me", response_model=UserResponse)
def get_me(current_user: dict = Depends(get_current_user)) -> UserResponse:
    """Return the currently authenticated user profile."""
    return UserResponse(**sanitize_user(current_user))


def _hash_reset_token(raw_token: str) -> str:
    return hashlib.sha256(raw_token.encode("utf-8")).hexdigest()


@router.get("/email-status", response_model=EmailStatusResponse)
def get_email_status() -> EmailStatusResponse:
    """Public check indicating whether transactional password-reset email is configured."""
    return EmailStatusResponse(
        email_configured=settings.email_configured,
        provider=settings.email_provider,
    )


@router.post("/forgot-password", response_model=ForgotPasswordResponse)
def forgot_password(payload: ForgotPasswordRequest) -> ForgotPasswordResponse:
    """Generate a single-use password reset link and dispatch via email (anti-enumeration)."""
    generic_msg = (
        "If an account exists for that email, we have sent a password reset link. "
        f"It expires in {settings.RESET_TOKEN_EXPIRE_MINUTES} minutes."
    )
    if not settings.email_configured:
        return ForgotPasswordResponse(
            accepted=False,
            email_configured=False,
            message=(
                "Email delivery is not configured yet on this deployment. "
                "Add RESEND_API_KEY (or SMTP credentials) in Vercel Environment Variables to enable reset emails."
            ),
        )

    user = get_user_by_email(payload.email)
    # Never reveal account existence, and never allow resetting the shared Demo Analyst sandbox.
    if user is None or not user.get("is_active", 1) or user["email"].lower() == settings.DEMO_USER_EMAIL.strip().lower():
        return ForgotPasswordResponse(
            accepted=True,
            email_configured=True,
            message=generic_msg,
        )

    if has_recent_password_reset(user["id"], within_seconds=60):
        return ForgotPasswordResponse(
            accepted=True,
            email_configured=True,
            message=generic_msg,
        )

    raw_token = secrets.token_urlsafe(32)
    token_hash = _hash_reset_token(raw_token)
    expires_at = (
        datetime.now(timezone.utc) + timedelta(minutes=settings.RESET_TOKEN_EXPIRE_MINUTES)
    ).isoformat()

    create_password_reset_token(
        reset_id=str(uuid.uuid4()),
        user_id=user["id"],
        token_hash=token_hash,
        expires_at=expires_at,
    )

    reset_url = f"{settings.public_base_url}/?{urlencode({'reset_token': raw_token})}"
    send_password_reset_email(
        to_email=user["email"],
        full_name=user.get("full_name") or "",
        reset_url=reset_url,
        expires_minutes=settings.RESET_TOKEN_EXPIRE_MINUTES,
    )
    return ForgotPasswordResponse(
        accepted=True,
        email_configured=True,
        message=generic_msg,
    )


@router.post("/reset-password", response_model=ResetPasswordResponse)
def reset_password(payload: ResetPasswordRequest) -> ResetPasswordResponse:
    """Validate single-use reset token, update password hash, and revoke all active sessions."""
    token_hash = _hash_reset_token(payload.token.strip())
    record = get_valid_password_reset_by_hash(token_hash)
    if record is None:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="This password reset link is invalid or has expired. Please request a new one.",
        )

    new_hash = hash_password(payload.new_password)
    ok = consume_password_reset_and_update_password(
        reset_id=record["id"],
        user_id=record["user_id"],
        new_password_hash=new_hash,
    )
    if not ok:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="This password reset link has already been used. Please request a new one.",
        )

    return ResetPasswordResponse(
        reset=True,
        message="Password updated successfully. Please sign in with your new password.",
    )
