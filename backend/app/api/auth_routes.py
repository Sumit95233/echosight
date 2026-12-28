"""Authentication routes: signup, login, 1-click demo login, logout, and profile."""

from __future__ import annotations

import uuid
from datetime import datetime, timezone

from fastapi import APIRouter, Depends, HTTPException, status

from app.auth import (
    create_user_session_token,
    ensure_demo_user,
    get_current_auth,
    get_current_user,
    hash_password,
    sanitize_user,
    verify_password,
)
from app.database import (
    count_user_jobs,
    create_user,
    get_user_by_email,
    revoke_session,
    save_analysis_job,
    update_user_last_login,
)
from app.ml import get_analyzer
from app.schemas import (
    AuthResponse,
    LoginRequest,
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

    user = create_user(
        user_id=str(uuid.uuid4()),
        full_name=payload.full_name,
        email=payload.email,
        password_hash=hash_password(payload.password),
        role="user",
    )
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
