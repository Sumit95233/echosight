"""Application settings loaded from environment variables and backend/.env."""

from __future__ import annotations

import os
import secrets
from pathlib import Path

from pydantic_settings import BaseSettings, SettingsConfigDict

BACKEND_DIR = Path(__file__).resolve().parent.parent


def _resolve_path(raw: str) -> Path:
    path = Path(raw)
    return path.resolve() if path.is_absolute() else (BACKEND_DIR / path).resolve()


class Settings(BaseSettings):
    """Typed runtime configuration for the EchoSight API."""

    model_config = SettingsConfigDict(
        env_file=str(BACKEND_DIR / ".env"),
        env_file_encoding="utf-8",
        extra="ignore",
    )

    APP_NAME: str = "EchoSight"
    APP_ENV: str = "development"
    HOST: str = "0.0.0.0"
    PORT: int = 8000
    DATABASE_PATH: str = "./echosight.db"
    DATABASE_URL: str = ""
    POSTGRES_URL: str = ""
    MODEL_DIR: str = "./saved_models"
    DATA_PATH: str = "./data/sample_dataset.csv"
    CORS_ORIGINS: str = "http://localhost:5173,http://127.0.0.1:5173"
    SCRAPE_TIMEOUT: int = 15
    MAX_SCRAPE_ITEMS: int = 200
    MAX_CSV_ROWS: int = 1000
    USER_AGENT: str = (
        "Mozilla/5.0 (Windows NT 10.0; Win64; x64) "
        "AppleWebKit/537.36 (KHTML, like Gecko) "
        "Chrome/131.0.0.0 Safari/537.36"
    )
    REDDIT_USER_AGENT: str = "EchoSight/1.0 (Sentiment Analysis Dashboard)"

    # Authentication & JWT configuration (set JWT_SECRET_KEY in backend/.env)
    JWT_SECRET_KEY: str = ""
    JWT_ALGORITHM: str = "HS256"
    JWT_EXPIRE_MINUTES: int = 10080
    DEMO_USER_NAME: str = "Demo Analyst"
    DEMO_USER_EMAIL: str = "demo@echosight.ai"
    DEMO_USER_PASSWORD: str = "EchoSight@2026!"

    # Password reset & transactional email (Resend HTTPS API or SMTP TLS)
    APP_PUBLIC_URL: str = "http://127.0.0.1:5173"
    RESET_TOKEN_EXPIRE_MINUTES: int = 30
    RESEND_API_KEY: str = ""
    SMTP_HOST: str = ""
    SMTP_PORT: int = 587
    SMTP_USER: str = ""
    SMTP_PASSWORD: str = ""
    SMTP_USE_TLS: bool = True
    MAIL_FROM: str = "EchoSight <onboarding@resend.dev>"

    def model_post_init(self, __context: object) -> None:
        if not self.JWT_SECRET_KEY:
            # Ephemeral cryptographically secure fallback if env var is omitted.
            self.JWT_SECRET_KEY = secrets.token_urlsafe(48)

    @property
    def cors_origins_list(self) -> list[str]:
        return [origin.strip() for origin in self.CORS_ORIGINS.split(",") if origin.strip()]

    @property
    def is_vercel(self) -> bool:
        return bool(os.environ.get("VERCEL") or os.environ.get("VERCEL_ENV"))

    @property
    def postgres_url(self) -> str:
        raw = (self.DATABASE_URL or self.POSTGRES_URL).strip()
        if raw.startswith("postgres://"):
            return "postgresql://" + raw[len("postgres://") :]
        return raw

    @property
    def use_postgres(self) -> bool:
        return bool(self.postgres_url)

    @property
    def db_backend(self) -> str:
        return "postgres" if self.use_postgres else "sqlite"

    @property
    def database_file(self) -> Path:
        raw = self.DATABASE_PATH.strip()
        # Vercel's deployment filesystem is read-only; default relative SQLite path to /tmp.
        if self.is_vercel and raw in {"./echosight.db", "echosight.db"}:
            return Path("/tmp/echosight.db")
        return _resolve_path(raw)

    @property
    def model_directory(self) -> Path:
        return _resolve_path(self.MODEL_DIR)

    @property
    def writable_model_directory(self) -> Path:
        # Vercel deployment filesystem is read-only; retrained artifacts write to /tmp.
        if self.is_vercel:
            return Path("/tmp/saved_models")
        return self.model_directory

    @property
    def data_file(self) -> Path:
        return _resolve_path(self.DATA_PATH)

    @property
    def vectorizer_path(self) -> Path:
        return self.model_directory / "tfidf_vectorizer.pkl"

    @property
    def classifier_path(self) -> Path:
        return self.model_directory / "sentiment_classifier.pkl"

    @property
    def metrics_path(self) -> Path:
        return self.model_directory / "model_metrics.json"

    @property
    def email_provider(self) -> str:
        if self.RESEND_API_KEY.strip():
            return "resend"
        if self.SMTP_HOST.strip() and self.SMTP_USER.strip() and self.SMTP_PASSWORD.strip():
            return "smtp"
        return "unconfigured"

    @property
    def email_configured(self) -> bool:
        return self.email_provider != "unconfigured"

    @property
    def public_base_url(self) -> str:
        raw = self.APP_PUBLIC_URL.strip().rstrip("/")
        if raw and not (self.is_vercel and "127.0.0.1" in raw):
            return raw
        vercel_url = os.environ.get("VERCEL_PROJECT_PRODUCTION_URL", "").strip()
        if vercel_url:
            return f"https://{vercel_url.rstrip('/')}"
        return raw or "http://127.0.0.1:5173"


settings = Settings()
