"""Password hashing (stdlib scrypt), JWT issuance/verification, and auth dependency."""

from __future__ import annotations

import hashlib
import hmac
import secrets
import uuid
from datetime import datetime, timedelta, timezone
from typing import Any

import jwt
from fastapi import Depends, HTTPException, status
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer

from app.config import settings
from app.database import (
    create_session,
    create_user,
    get_active_session_by_jti,
    get_user_by_email,
    get_user_by_id,
)

_SCRYPT_N = 16384
_SCRYPT_R = 8
_SCRYPT_P = 1
_SCRYPT_DKLEN = 32

bearer_scheme = HTTPBearer(auto_error=False)


def hash_password(password: str) -> str:
    """Hash a password with memory-hard scrypt and a random 16-byte salt."""
    salt = secrets.token_bytes(16)
    digest = hashlib.scrypt(
        password.encode("utf-8"),
        salt=salt,
        n=_SCRYPT_N,
        r=_SCRYPT_R,
        p=_SCRYPT_P,
        dklen=_SCRYPT_DKLEN,
    )
    return f"scrypt${_SCRYPT_N}${_SCRYPT_R}${_SCRYPT_P}${salt.hex()}${digest.hex()}"


def verify_password(password: str, stored_hash: str) -> bool:
    """Constant-time verification of a plaintext password against a stored scrypt hash."""
    try:
        scheme, n_str, r_str, p_str, salt_hex, hash_hex = stored_hash.split("$")
        if scheme != "scrypt":
            return False
        salt = bytes.fromhex(salt_hex)
        expected = bytes.fromhex(hash_hex)
        candidate = hashlib.scrypt(
            password.encode("utf-8"),
            salt=salt,
            n=int(n_str),
            r=int(r_str),
            p=int(p_str),
            dklen=len(expected),
        )
        return hmac.compare_digest(candidate, expected)
    except (ValueError, TypeError):
        return False


def create_user_session_token(user: dict[str, Any]) -> tuple[str, str]:
    """Mint a signed HS256 JWT and record its jti in SQLite sessions for revocation."""
    now = datetime.now(timezone.utc)
    expires = now + timedelta(minutes=settings.JWT_EXPIRE_MINUTES)
    jti = str(uuid.uuid4())
    expires_iso = expires.isoformat()

    payload = {
        "sub": user["id"],
        "email": user["email"],
        "role": user["role"],
        "jti": jti,
        "iat": int(now.timestamp()),
        "exp": int(expires.timestamp()),
    }
    token = jwt.encode(
        payload,
        settings.JWT_SECRET_KEY,
        algorithm=settings.JWT_ALGORITHM,
    )
    create_session(
        session_id=str(uuid.uuid4()),
        user_id=user["id"],
        token_jti=jti,
        expires_at=expires_iso,
    )
    return token, expires_iso


def decode_token(token: str) -> dict[str, Any]:
    """Verify JWT signature and expiration."""
    try:
        return jwt.decode(
            token,
            settings.JWT_SECRET_KEY,
            algorithms=[settings.JWT_ALGORITHM],
        )
    except jwt.ExpiredSignatureError as exc:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Session expired. Please sign in again.",
            headers={"WWW-Authenticate": "Bearer"},
        ) from exc
    except jwt.PyJWTError as exc:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid authentication token.",
            headers={"WWW-Authenticate": "Bearer"},
        ) from exc


def sanitize_user(user: dict[str, Any]) -> dict[str, Any]:
    """Strip password_hash before returning user records to API callers."""
    return {
        "id": user["id"],
        "full_name": user["full_name"],
        "email": user["email"],
        "role": user["role"],
        "created_at": user["created_at"],
        "last_login_at": user.get("last_login_at"),
    }


def ensure_demo_user() -> dict[str, Any]:
    """Idempotently create the sandbox Demo Analyst account configured in settings."""
    existing = get_user_by_email(settings.DEMO_USER_EMAIL)
    if existing:
        return existing
    return create_user(
        user_id=str(uuid.uuid4()),
        full_name=settings.DEMO_USER_NAME,
        email=settings.DEMO_USER_EMAIL,
        password_hash=hash_password(settings.DEMO_USER_PASSWORD),
        role="demo",
    )


def get_current_auth(
    credentials: HTTPAuthorizationCredentials | None = Depends(bearer_scheme),
) -> tuple[dict[str, Any], str]:
    """FastAPI dependency validating Bearer JWT, active SQLite session, and user status."""
    if credentials is None or credentials.scheme.lower() != "bearer":
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Authentication required. Please log in.",
            headers={"WWW-Authenticate": "Bearer"},
        )

    payload = decode_token(credentials.credentials)
    jti = payload.get("jti")
    user_id = payload.get("sub")
    if not jti or not user_id:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Malformed authentication token.",
            headers={"WWW-Authenticate": "Bearer"},
        )

    session = get_active_session_by_jti(jti)
    if session is None or session["user_id"] != user_id:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Session revoked or expired. Please sign in again.",
            headers={"WWW-Authenticate": "Bearer"},
        )

    user = get_user_by_id(user_id)
    if user is None or not user.get("is_active", 1):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Account is inactive or no longer exists.",
            headers={"WWW-Authenticate": "Bearer"},
        )
    return user, jti


def get_current_user(
    auth_tuple: tuple[dict[str, Any], str] = Depends(get_current_auth),
) -> dict[str, Any]:
    """Convenience dependency returning only the sanitized user dict."""
    return auth_tuple[0]
