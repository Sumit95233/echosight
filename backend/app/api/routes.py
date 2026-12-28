"""FastAPI route handlers for sentiment analysis, sample datasets, and history."""

from __future__ import annotations

from datetime import datetime, timezone
from typing import Any

import pandas as pd
from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy.orm import Session

from app.config import get_settings
from app.database import (
    delete_analysis,
    get_analysis_by_id,
    get_db,
    list_analyses,
    save_analysis,
    serialize_run,
)
from app.ml.analyzer import get_analyzer
from app.ml.train import train_model
from app.schemas import (
    AnalysisResponse,
    AnalyzeRequest,
    AnalyzeTextRequest,
    HealthResponse,
    HistoryItem,
    SinglePredictionResponse,
)
from app.scraper import scrape_product_reviews, scrape_social_posts

router = APIRouter(prefix="/api", tags=["sentiment"])


def _load_sample_items(max_items: int = 90) -> list[dict[str, Any]]:
    """Load representative reviews from backend/data/sample_dataset.csv."""
    settings = get_settings()
    csv_path = settings.sample_dataset_path
    if not csv_path.exists():
        return []
    df = pd.read_csv(csv_path).dropna(subset=["text"])
    if len(df) > max_items:
        # Take balanced slice across sentiment labels when available.
        if "sentiment" in df.columns:
            per_class = max(1, max_items // max(1, df["sentiment"].nunique()))
            groups = [
                g.sample(n=min(len(g), per_class), random_state=42)
                for _, g in df.groupby("sentiment", sort=True)
            ]
            sampled = pd.concat(groups, ignore_index=True)
            df = sampled.head(max_items)
        else:
            df = df.head(max_items)

    today = datetime.now(timezone.utc).strftime("%Y-%m-%d")
    items: list[dict[str, Any]] = []
    for row in df.to_dict(orient="records"):
        rating_val = row.get("rating")
        items.append(
            {
                "text": str(row.get("text", "")),
                "author": str(row.get("author") or "sample_user"),
                "rating": float(rating_val) if pd.notna(rating_val) else None,
                "source": str(row.get("source") or "sample"),
                "date": str(row.get("date") or today)[:10],
            }
        )
    return items


@router.get("/health", response_model=HealthResponse)
def health_check() -> HealthResponse:
    """Return service health, version, and ML artifact load status."""
    settings = get_settings()
    analyzer = get_analyzer()
    return HealthResponse(
        status="ok",
        app_name=settings.app_name,
        version=settings.app_version,
        model_loaded=analyzer.is_loaded,
        database_ready=True,
    )


@router.post("/analyze/text", response_model=SinglePredictionResponse)
def analyze_single_text(payload: AnalyzeTextRequest) -> SinglePredictionResponse:
    """Score a single text snippet without persisting a full analysis run."""
    analyzer = get_analyzer()
    result = analyzer.predict_one(payload.text)
    return SinglePredictionResponse(**result)


@router.get("/sample", response_model=AnalysisResponse)
def get_sample_analysis(
    max_items: int = Query(default=60, ge=10, le=180),
    db: Session = Depends(get_db),
) -> AnalysisResponse:
    """Analyze the bundled sample dataset and persist it for exploration."""
    raw_items = _load_sample_items(max_items=max_items)
    if not raw_items:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Sample dataset CSV is missing on the server.",
        )
    analyzer = get_analyzer()
    analytics = analyzer.analyze_items(raw_items)
    run = save_analysis(
        db,
        target="EchoSight Sample Dataset",
        source_type="sample",
        data_origin="sample",
        notice="Loaded from bundled sample_dataset.csv for instant dashboard preview.",
        **analytics,
    )
    return AnalysisResponse(**serialize_run(run))


@router.post("/analyze", response_model=AnalysisResponse)
def analyze_target(
    payload: AnalyzeRequest,
    db: Session = Depends(get_db),
) -> AnalysisResponse:
    """Ingest reviews from URL, social APIs, manual text, or sample dataset."""
    mode = payload.source_type
    target = payload.target.strip()
    today = datetime.now(timezone.utc).strftime("%Y-%m-%d")

    if mode == "auto":
        if payload.texts:
            mode = "text"
        elif target.lower().startswith(("http://", "https://")):
            mode = "product"
        elif target:
            mode = "social"
        else:
            mode = "sample"

    raw_items: list[dict[str, Any]] = []
    data_origin = "live"
    notice: str | None = None

    if mode == "text":
        cleaned_texts = [t.strip() for t in (payload.texts or []) if t and t.strip()]
        if not cleaned_texts:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Provide at least one non-empty review line when using manual text mode.",
            )
        raw_items = [
            {
                "text": text[:1500],
                "author": f"reviewer_{idx + 1}",
                "rating": None,
                "source": "manual_input",
                "date": today,
            }
            for idx, text in enumerate(cleaned_texts[: payload.max_items])
        ]
        target = target or f"Manual Batch ({len(raw_items)} reviews)"
        data_origin = "manual"

    elif mode == "sample":
        raw_items = _load_sample_items(max_items=payload.max_items)
        target = target or "EchoSight Sample Dataset"
        data_origin = "sample"
        notice = "Loaded bundled sample_dataset.csv."

    elif mode == "product":
        if not target:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Enter a valid product page URL to scrape reviews.",
            )
        raw_items, error = scrape_product_reviews(target, max_items=payload.max_items)
        if not raw_items:
            raw_items = _load_sample_items(max_items=min(payload.max_items, 36))
            data_origin = "fallback_demo"
            notice = f"{error} Showing sample demo reviews so you can preview the dashboard."

    elif mode == "social":
        if not target:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Enter a product name, brand, or topic to analyze social discussions.",
            )
        raw_items, error = scrape_social_posts(target, max_items=payload.max_items)
        if not raw_items:
            raw_items = _load_sample_items(max_items=min(payload.max_items, 36))
            data_origin = "fallback_demo"
            notice = f"{error} Showing sample demo reviews so you can preview the dashboard."

    if not raw_items:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail="No reviews were available to analyze.",
        )

    analyzer = get_analyzer()
    analytics = analyzer.analyze_items(raw_items)
    run = save_analysis(
        db,
        target=target,
        source_type=mode,
        data_origin=data_origin,
        notice=notice,
        **analytics,
    )
    return AnalysisResponse(**serialize_run(run))


@router.get("/history", response_model=list[HistoryItem])
def get_history(
    limit: int = Query(default=50, ge=1, le=200),
    offset: int = Query(default=0, ge=0),
    db: Session = Depends(get_db),
) -> list[HistoryItem]:
    """List past analysis runs ordered newest first."""
    runs = list_analyses(db, limit=limit, offset=offset)
    return [
        HistoryItem(
            id=run.id,
            target=run.target,
            source_type=run.source_type,
            data_origin=run.data_origin,
            total_reviews=run.total_reviews,
            positive_pct=run.positive_pct,
            neutral_pct=run.neutral_pct,
            negative_pct=run.negative_pct,
            sentiment_score=run.sentiment_score,
            avg_confidence=run.avg_confidence,
            created_at=run.created_at,
        )
        for run in runs
    ]


@router.get("/history/{analysis_id}", response_model=AnalysisResponse)
def get_history_detail(analysis_id: int, db: Session = Depends(get_db)) -> AnalysisResponse:
    """Retrieve full analytics and review rows for a saved analysis run."""
    run = get_analysis_by_id(db, analysis_id)
    if run is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Analysis run #{analysis_id} not found.",
        )
    return AnalysisResponse(**serialize_run(run))


@router.delete("/history/{analysis_id}", status_code=status.HTTP_204_NO_CONTENT)
def remove_history_item(analysis_id: int, db: Session = Depends(get_db)) -> None:
    """Delete a saved analysis run and its associated review rows."""
    deleted = delete_analysis(db, analysis_id)
    if not deleted:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Analysis run #{analysis_id} not found.",
        )


@router.post("/model/retrain")
def retrain_sentiment_model() -> dict[str, Any]:
    """Retrain TF-IDF + Logistic Regression artifacts and reload them into memory."""
    metrics = train_model()
    get_analyzer().reload()
    return {
        "status": "retrained",
        "samples": metrics["samples"],
        "vocab_size": metrics["vocab_size"],
        "eval_accuracy": metrics["eval_accuracy"],
    }
