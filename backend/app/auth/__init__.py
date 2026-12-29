"""Authentication and security exports for EchoSight."""

from .mailer import send_password_reset_email
from .security import (
    create_user_session_token,
    ensure_demo_user,
    get_current_auth,
    get_current_user,
    hash_password,
    sanitize_user,
    verify_password,
)

__all__ = [
    "create_user_session_token",
    "ensure_demo_user",
    "get_current_auth",
    "get_current_user",
    "hash_password",
    "sanitize_user",
    "send_password_reset_email",
    "verify_password",
]
