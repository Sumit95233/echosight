"""FastAPI application entry point for EchoSight."""

from __future__ import annotations

from collections.abc import AsyncIterator
from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.api import auth_router, router
from app.api.auth_routes import seed_demo_jobs_if_empty
from app.auth import ensure_demo_user
from app.config import settings
from app.database import init_db
from app.ml import get_analyzer


@asynccontextmanager
async def lifespan(_: FastAPI) -> AsyncIterator[None]:
    """Initialize DB schema (Postgres/SQLite), preload ML models, and seed demo account."""
    init_db()
    get_analyzer().ensure_loaded()
    demo_user = ensure_demo_user()
    seed_demo_jobs_if_empty(demo_user["id"])
    yield


app = FastAPI(
    title="EchoSight API",
    version="2.0.0",
    description=(
        "Authenticated full-stack sentiment analysis API combining NLTK VADER, "
        "scikit-learn TF-IDF + Logistic Regression, scraping, and PostgreSQL/SQLite sessions."
    ),
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origins_list,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(auth_router)
app.include_router(router)


@app.get("/", tags=["root"])
def root() -> dict[str, str]:
    """Return service metadata and helpful documentation links."""
    return {
        "app": settings.APP_NAME,
        "version": "2.0.0",
        "environment": settings.APP_ENV,
        "health": "/api/health",
        "docs": "/docs",
    }
