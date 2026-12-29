"""Root ASGI entrypoint exporting the FastAPI app for Vercel Python runtime."""

from app.main import app

__all__ = ["app"]
