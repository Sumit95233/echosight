"""SQLAlchemy SQLite persistence layer for EchoSight analysis runs and reviews."""

from __future__ import annotations

import json
from collections.abc import Generator
from datetime import datetime, timezone
from typing import Any, Optional

from sqlalchemy import (
    DateTime,
    Float,
    ForeignKey,
    Integer,
    String,
    Text,
    create_engine,
    desc,
)
from sqlalchemy.orm import (
    DeclarativeBase,
    Mapped,
    Session,
    mapped_column,
    relationship,
    sessionmaker,
)

from app.config import get_settings

settings = get_settings()
db_url = settings.resolved_database_url
connect_args = {"check_same_thread": False} if db_url.startswith("sqlite") else {}

engine = create_engine(db_url, connect_args=connect_args, future=True)
SessionLocal = sessionmaker(bind=engine, autoflush=False, autocommit=False, expire_on_commit=False)


class Base(DeclarativeBase):
    """Base declarative class for ORM models."""


class AnalysisRun(Base):
    """Stores metadata and aggregate analytics for a single EchoSight run."""

    __tablename__ = "analysis_runs"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    target: Mapped[str] = mapped_column(String(500), nullable=False)
    source_type: Mapped[str] = mapped_column(String(50), nullable=False, default="auto")
    data_origin: Mapped[str] = mapped_column(String(50), nullable=False, default="live")
    notice: Mapped[Optional[str]] = mapped_column(Text, nullable=True)

    total_reviews: Mapped[int] = mapped_column(Integer, nullable=False, default=0)
    positive_count: Mapped[int] = mapped_column(Integer, nullable=False, default=0)
    neutral_count: Mapped[int] = mapped_column(Integer, nullable=False, default=0)
    negative_count: Mapped[int] = mapped_column(Integer, nullable=False, default=0)
    positive_pct: Mapped[float] = mapped_column(Float, nullable=False, default=0.0)
    neutral_pct: Mapped[float] = mapped_column(Float, nullable=False, default=0.0)
    negative_pct: Mapped[float] = mapped_column(Float, nullable=False, default=0.0)
    avg_confidence: Mapped[float] = mapped_column(Float, nullable=False, default=0.0)
    sentiment_score: Mapped[float] = mapped_column(Float, nullable=False, default=0.0)

    distribution_json: Mapped[str] = mapped_column(Text, nullable=False, default="[]")
    trend_json: Mapped[str] = mapped_column(Text, nullable=False, default="[]")
    keywords_json: Mapped[str] = mapped_column(Text, nullable=False, default="[]")
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        nullable=False,
        default=lambda: datetime.now(timezone.utc),
    )

    reviews: Mapped[list["ReviewRecord"]] = relationship(
        "ReviewRecord",
        back_populates="analysis",
        cascade="all, delete-orphan",
        order_by="ReviewRecord.id",
    )


class ReviewRecord(Base):
    """Stores an individual analyzed review tied to an AnalysisRun."""

    __tablename__ = "review_records"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    analysis_id: Mapped[int] = mapped_column(
        Integer, ForeignKey("analysis_runs.id", ondelete="CASCADE"), nullable=False, index=True
    )
    text: Mapped[str] = mapped_column(Text, nullable=False)
    author: Mapped[str] = mapped_column(String(120), nullable=False, default="Anonymous")
    rating: Mapped[Optional[float]] = mapped_column(Float, nullable=True)
    source: Mapped[str] = mapped_column(String(80), nullable=False, default="unknown")
    review_date: Mapped[str] = mapped_column(String(32), nullable=False)
    sentiment: Mapped[str] = mapped_column(String(20), nullable=False, index=True)
    confidence: Mapped[float] = mapped_column(Float, nullable=False, default=0.0)
    keywords_json: Mapped[str] = mapped_column(Text, nullable=False, default="[]")

    analysis: Mapped["AnalysisRun"] = relationship("AnalysisRun", back_populates="reviews")


def init_db() -> None:
    """Create database tables if they do not already exist."""
    Base.metadata.create_all(bind=engine)


def get_db() -> Generator[Session, None, None]:
    """FastAPI dependency yielding a scoped SQLAlchemy session."""
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()


def save_analysis(
    db: Session,
    *,
    target: str,
    source_type: str,
    data_origin: str,
    notice: Optional[str],
    kpis: dict[str, Any],
    distribution: list[dict[str, Any]],
    trend: list[dict[str, Any]],
    top_keywords: list[dict[str, Any]],
    reviews: list[dict[str, Any]],
) -> AnalysisRun:
    """Persist an analysis run and all associated reviews inside a transaction."""
    run = AnalysisRun(
        target=target[:500],
        source_type=source_type,
        data_origin=data_origin,
        notice=notice,
        total_reviews=kpis["total_reviews"],
        positive_count=kpis["positive_count"],
        neutral_count=kpis["neutral_count"],
        negative_count=kpis["negative_count"],
        positive_pct=kpis["positive_pct"],
        neutral_pct=kpis["neutral_pct"],
        negative_pct=kpis["negative_pct"],
        avg_confidence=kpis["avg_confidence"],
        sentiment_score=kpis["sentiment_score"],
        distribution_json=json.dumps(distribution),
        trend_json=json.dumps(trend),
        keywords_json=json.dumps(top_keywords),
    )
    run.reviews = [
        ReviewRecord(
            text=item["text"],
            author=item.get("author") or "Anonymous",
            rating=item.get("rating"),
            source=item.get("source") or source_type,
            review_date=item.get("date") or datetime.now(timezone.utc).strftime("%Y-%m-%d"),
            sentiment=item["sentiment"],
            confidence=float(item["confidence"]),
            keywords_json=json.dumps(item.get("keywords", [])),
        )
        for item in reviews
    ]
    db.add(run)
    db.commit()
    db.refresh(run)
    return run


def list_analyses(db: Session, limit: int = 50, offset: int = 0) -> list[AnalysisRun]:
    """Fetch recent analysis runs ordered newest first."""
    return (
        db.query(AnalysisRun)
        .order_by(desc(AnalysisRun.created_at), desc(AnalysisRun.id))
        .offset(offset)
        .limit(limit)
        .all()
    )


def get_analysis_by_id(db: Session, analysis_id: int) -> Optional[AnalysisRun]:
    """Return a single AnalysisRun with its reviews, or None if not found."""
    return db.query(AnalysisRun).filter(AnalysisRun.id == analysis_id).first()


def delete_analysis(db: Session, analysis_id: int) -> bool:
    """Delete an analysis run and cascade-remove its reviews."""
    run = db.query(AnalysisRun).filter(AnalysisRun.id == analysis_id).first()
    if run is None:
        return False
    db.delete(run)
    db.commit()
    return True


def serialize_run(run: AnalysisRun) -> dict[str, Any]:
    """Convert an ORM AnalysisRun into the API response dictionary shape."""
    return {
        "id": run.id,
        "target": run.target,
        "source_type": run.source_type,
        "data_origin": run.data_origin,
        "notice": run.notice,
        "created_at": run.created_at,
        "kpis": {
            "total_reviews": run.total_reviews,
            "positive_count": run.positive_count,
            "neutral_count": run.neutral_count,
            "negative_count": run.negative_count,
            "positive_pct": run.positive_pct,
            "neutral_pct": run.neutral_pct,
            "negative_pct": run.negative_pct,
            "avg_confidence": run.avg_confidence,
            "sentiment_score": run.sentiment_score,
        },
        "distribution": json.loads(run.distribution_json or "[]"),
        "trend": json.loads(run.trend_json or "[]"),
        "top_keywords": json.loads(run.keywords_json or "[]"),
        "reviews": [
            {
                "id": r.id,
                "text": r.text,
                "author": r.author,
                "rating": r.rating,
                "source": r.source,
                "date": r.review_date,
                "sentiment": r.sentiment,
                "confidence": r.confidence,
                "keywords": json.loads(r.keywords_json or "[]"),
            }
            for r in run.reviews
        ],
    }
