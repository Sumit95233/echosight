"""Application configuration loaded from environment variables and .env."""

from __future__ import annotations

from functools import lru_cache
from pathlib import Path

from pydantic_settings import BaseSettings, SettingsConfigDict

BACKEND_DIR = Path(__file__).resolve().parent.parent


class Settings(BaseSettings):
    """Typed runtime configuration for EchoSight backend."""

    model_config = SettingsConfigDict(
        env_file=str(BACKEND_DIR / ".env"),
        env_file_encoding="utf-8",
        extra="ignore",
    )

    app_name: str = "EchoSight"
    app_version: str = "1.0.0"
    debug: bool = True
    database_url: str = f"sqlite:///{(BACKEND_DIR / 'echosight.db').as_posix()}"
    cors_origins: str = "http://localhost:5173,http://127.0.0.1:5173"
    model_dir: str = "saved_models"
    data_dir: str = "data"
    scrape_timeout: int = 12
    max_reviews: int = 50
    user_agent: str = (
        "EchoSight/1.0 (+https://github.com/Sumit95233/echosight; sentiment research)"
    )

    @property
    def cors_origin_list(self) -> list[str]:
        """Parse comma-separated CORS origins into a clean list."""
        return [origin.strip() for origin in self.cors_origins.split(",") if origin.strip()]

    @property
    def resolved_model_dir(self) -> Path:
        """Resolve model artifact directory relative to backend root."""
        path = Path(self.model_dir)
        return path if path.is_absolute() else BACKEND_DIR / path

    @property
    def resolved_data_dir(self) -> Path:
        """Resolve data directory relative to backend root."""
        path = Path(self.data_dir)
        return path if path.is_absolute() else BACKEND_DIR / path

    @property
    def resolved_database_url(self) -> str:
        """Anchor relative SQLite URLs to backend root for predictable execution."""
        prefix = "sqlite:///./"
        if self.database_url.startswith(prefix):
            rel_name = self.database_url[len(prefix):]
            return f"sqlite:///{(BACKEND_DIR / rel_name).as_posix()}"
        return self.database_url

    @property
    def vectorizer_path(self) -> Path:
        return self.resolved_model_dir / "tfidf_vectorizer.pkl"

    @property
    def classifier_path(self) -> Path:
        return self.resolved_model_dir / "sentiment_classifier.pkl"

    @property
    def sample_dataset_path(self) -> Path:
        return self.resolved_data_dir / "sample_dataset.csv"


@lru_cache(maxsize=1)
def get_settings() -> Settings:
    """Return cached settings singleton."""
    return Settings()
