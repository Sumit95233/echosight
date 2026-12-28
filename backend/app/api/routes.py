"""Protected FastAPI REST endpoints for EchoSight analysis, history, export, and ML ops."""

from __future__ import annotations

import csv
import io
import re
import uuid
from datetime import datetime, timedelta, timezone
from typing import Any

import pandas as pd
from fastapi import APIRouter, Depends, File, HTTPException, Query, UploadFile, status
from fastapi.responses import StreamingResponse

from app.auth import get_current_user
from app.database import (
    delete_job,
    get_all_jobs,
    get_job_by_id,
    save_analysis_job,
)
from app.ml import get_analyzer, reconstruct_dashboard_from_job
from app.ml.train import load_model_metrics, train_and_save_model
from app.schemas import (
    DashboardResponseSchema,
    JobSummarySchema,
    ModelMetricsSchema,
    ProductScrapeRequest,
    RawTextRequest,
    SocialScrapeRequest,
)
from app.scraper import scrape_product_reviews, scrape_social_posts

router = APIRouter(prefix="/api", tags=["echosight"])

_TEXT_COLUMN_CANDIDATES = ("text", "review", "comment", "content", "body", "feedback", "post")
_SAFE_FILENAME_RE = re.compile(r"[^a-zA-Z0-9_-]+")


def _csv_safe(value: Any) -> str:
    """Neutralize spreadsheet formula injection in exported CSV cells."""
    text = "" if value is None else str(value)
    if text and text[0] in ("=", "+", "-", "@", "\t", "\r"):
        return f"'{text}"
    return text


def _persist_and_build_response(
    *,
    user_id: str,
    source_type: str,
    source_label: str,
    scrape_mode: str,
    raw_items: list[dict[str, Any]],
) -> DashboardResponseSchema:
    analyzer = get_analyzer()
    analytics = analyzer.analyze_batch(raw_items)
    if analytics["kpis"]["total_items"] == 0:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail="No analyzable text items were found.",
        )

    job_id = str(uuid.uuid4())
    created_at = datetime.now(timezone.utc).isoformat()
    kpis = analytics["kpis"]

    job_record = {
        "id": job_id,
        "user_id": user_id,
        "source_type": source_type,
        "source_label": source_label[:500],
        "scrape_mode": scrape_mode,
        "total_items": kpis["total_items"],
        "positive_count": kpis["positive_count"],
        "neutral_count": kpis["neutral_count"],
        "negative_count": kpis["negative_count"],
        "avg_compound": kpis["avg_compound"],
        "net_sentiment_score": kpis["net_sentiment_score"],
        "model_used": "hybrid_vader_sklearn",
        "created_at": created_at,
    }
    save_analysis_job(job_record, analytics["items"])

    return DashboardResponseSchema(
        job_id=job_id,
        source_type=source_type,
        source_label=source_label[:500],
        created_at=created_at,
        scrape_mode=scrape_mode,
        kpis=kpis,
        trends=analytics["trends"],
        top_positive_keywords=analytics["top_positive_keywords"],
        top_negative_keywords=analytics["top_negative_keywords"],
        emotion_breakdown=analytics["emotion_breakdown"],
        items=analytics["items"],
    )


@router.get("/health")
def health_check() -> dict[str, Any]:
    """Public endpoint checking API liveness and ML model readiness."""
    analyzer = get_analyzer()
    return {
        "status": "ok",
        "app": "EchoSight",
        "model_ready": bool(analyzer.is_ready),
    }


@router.get("/model/metrics", response_model=ModelMetricsSchema)
def get_model_metrics() -> ModelMetricsSchema:
    """Public endpoint returning saved evaluation metrics for the classifier."""
    return ModelMetricsSchema(**load_model_metrics())


@router.post("/analyze/product", response_model=DashboardResponseSchema)
def analyze_product(
    payload: ProductScrapeRequest,
    current_user: dict[str, Any] = Depends(get_current_user),
) -> DashboardResponseSchema:
    """Scrape product reviews from URL (or fallback demo) and analyze sentiment."""
    try:
        raw_items, scrape_mode = scrape_product_reviews(
            url=payload.url,
            max_items=payload.max_items,
            use_demo_fallback=payload.use_demo_fallback,
        )
    except ValueError as exc:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=str(exc)) from exc

    if not raw_items:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail="Could not extract reviews from that URL. Enable demo fallback to preview.",
        )

    return _persist_and_build_response(
        user_id=current_user["id"],
        source_type="product_url",
        source_label=payload.url.strip(),
        scrape_mode=scrape_mode,
        raw_items=raw_items,
    )


@router.post("/analyze/social", response_model=DashboardResponseSchema)
def analyze_social(
    payload: SocialScrapeRequest,
    current_user: dict[str, Any] = Depends(get_current_user),
) -> DashboardResponseSchema:
    """Scrape social media discussions (or fallback demo) and analyze sentiment."""
    query = payload.query.strip()
    if not query:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Query/hashtag cannot be empty.",
        )

    raw_items, scrape_mode = scrape_social_posts(
        query=query,
        platform=payload.platform,
        max_items=payload.max_items,
        use_demo_fallback=payload.use_demo_fallback,
    )
    if not raw_items:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail="No social posts retrieved for that query.",
        )

    label = f"{query} ({payload.platform.strip().lower()})"
    return _persist_and_build_response(
        user_id=current_user["id"],
        source_type="social_query",
        source_label=label,
        scrape_mode=scrape_mode,
        raw_items=raw_items,
    )


@router.post("/analyze/text", response_model=DashboardResponseSchema)
def analyze_text(
    payload: RawTextRequest,
    current_user: dict[str, Any] = Depends(get_current_user),
) -> DashboardResponseSchema:
    """Analyze a list of manually pasted reviews or posts."""
    now = datetime.now(timezone.utc)
    cleaned = [t.strip() for t in payload.texts if t and t.strip()]
    if not cleaned:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Provide at least one non-empty line of text.",
        )

    raw_items = [
        {
            "raw_text": text[:2000],
            "author": f"Entry #{idx + 1}",
            "item_date": (now - timedelta(days=idx % 7)).strftime("%Y-%m-%d")
            if len(cleaned) > 6
            else now.strftime("%Y-%m-%d"),
            "rating": None,
        }
        for idx, text in enumerate(cleaned)
    ]

    return _persist_and_build_response(
        user_id=current_user["id"],
        source_type="raw_text",
        source_label=payload.title.strip() or "Custom Text Analysis",
        scrape_mode="direct",
        raw_items=raw_items,
    )


@router.post("/analyze/csv", response_model=DashboardResponseSchema)
async def analyze_csv(
    file: UploadFile = File(...),
    current_user: dict[str, Any] = Depends(get_current_user),
) -> DashboardResponseSchema:
    """Parse an uploaded CSV file and run batch sentiment analysis."""
    filename = file.filename or "upload.csv"
    if not filename.lower().endswith(".csv"):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Only .csv files are supported.",
        )

    content = await file.read()
    if not content:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Uploaded CSV file is empty.",
        )
    if len(content) > 5 * 1024 * 1024:
        raise HTTPException(
            status_code=status.HTTP_413_REQUEST_ENTITY_TOO_LARGE,
            detail="CSV file must be 5 MB or smaller.",
        )

    try:
        df = pd.read_csv(io.BytesIO(content))
    except Exception as exc:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Failed to parse CSV: {exc}",
        ) from exc

    lower_map = {str(col).strip().lower(): col for col in df.columns}
    text_col = next(
        (lower_map[name] for name in _TEXT_COLUMN_CANDIDATES if name in lower_map),
        None,
    )
    if text_col is None:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="CSV must include a 'text', 'review', or 'comment' column.",
        )

    date_col = lower_map.get("date") or lower_map.get("item_date") or lower_map.get("created_at")
    author_col = lower_map.get("author") or lower_map.get("user") or lower_map.get("name")
    rating_col = lower_map.get("rating") or lower_map.get("stars")

    now = datetime.now(timezone.utc)
    raw_items: list[dict[str, Any]] = []
    for idx, row in enumerate(df.head(500).to_dict(orient="records")):
        raw_val = row.get(text_col)
        if pd.isna(raw_val):
            continue
        text = str(raw_val).strip()
        if not text:
            continue

        item_date = (now - timedelta(days=idx % 14)).strftime("%Y-%m-%d")
        if date_col and pd.notna(row.get(date_col)):
            parsed = str(row.get(date_col)).strip()[:10]
            if re.match(r"^\d{4}-\d{2}-\d{2}$", parsed):
                item_date = parsed

        author = (
            str(row.get(author_col)).strip()[:80]
            if author_col and pd.notna(row.get(author_col))
            else f"Row #{idx + 1}"
        )
        rating = row.get(rating_col) if rating_col and pd.notna(row.get(rating_col)) else None

        raw_items.append(
            {
                "raw_text": text[:2000],
                "author": author,
                "item_date": item_date,
                "rating": rating,
            }
        )

    return _persist_and_build_response(
        user_id=current_user["id"],
        source_type="csv_upload",
        source_label=filename,
        scrape_mode="direct",
        raw_items=raw_items,
    )


@router.get("/history", response_model=list[JobSummarySchema])
def list_history(
    limit: int = Query(default=50, ge=1, le=200),
    current_user: dict[str, Any] = Depends(get_current_user),
) -> list[JobSummarySchema]:
    """Return the authenticated user's saved analysis jobs ordered newest first."""
    return [JobSummarySchema(**row) for row in get_all_jobs(limit=limit, user_id=current_user["id"])]


@router.get("/history/{job_id}", response_model=DashboardResponseSchema)
def get_history_job(
    job_id: str,
    current_user: dict[str, Any] = Depends(get_current_user),
) -> DashboardResponseSchema:
    """Reconstruct and return a saved dashboard report owned by the caller."""
    job = get_job_by_id(job_id, user_id=current_user["id"])
    if job is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Analysis job '{job_id}' not found.",
        )
    return DashboardResponseSchema(**reconstruct_dashboard_from_job(job))


@router.delete("/history/{job_id}")
def delete_history_job(
    job_id: str,
    current_user: dict[str, Any] = Depends(get_current_user),
) -> dict[str, Any]:
    """Delete a saved analysis job owned by the caller."""
    deleted = delete_job(job_id, user_id=current_user["id"])
    if not deleted:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Analysis job '{job_id}' not found.",
        )
    return {"deleted": True, "job_id": job_id}


@router.get("/export/{job_id}")
def export_job_csv(
    job_id: str,
    current_user: dict[str, Any] = Depends(get_current_user),
) -> StreamingResponse:
    """Stream all analyzed items for an owned job as a downloadable CSV report."""
    job = get_job_by_id(job_id, user_id=current_user["id"])
    if job is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Analysis job '{job_id}' not found.",
        )

    buffer = io.StringIO()
    writer = csv.writer(buffer)
    writer.writerow(
        [
            "item_date",
            "author",
            "sentiment",
            "emotion_tag",
            "confidence",
            "vader_compound",
            "ml_probability",
            "rating",
            "keywords",
            "raw_text",
        ]
    )
    for item in job.get("items", []):
        writer.writerow(
            [
                _csv_safe(item["item_date"]),
                _csv_safe(item["author"]),
                _csv_safe(item["sentiment"]),
                _csv_safe(item["emotion_tag"]),
                item["confidence"],
                item["vader_compound"],
                item["ml_probability"],
                item["rating"] if item["rating"] is not None else "",
                _csv_safe(", ".join(item.get("keywords", []))),
                _csv_safe(item["raw_text"]),
            ]
        )

    buffer.seek(0)
    safe_label = _SAFE_FILENAME_RE.sub("_", job["source_label"])[:40].strip("_") or "report"
    filename = f"echosight_{safe_label}_{job_id[:8]}.csv"
    return StreamingResponse(
        iter([buffer.getvalue()]),
        media_type="text/csv; charset=utf-8",
        headers={"Content-Disposition": f'attachment; filename="{filename}"'},
    )


@router.post("/model/retrain", response_model=ModelMetricsSchema)
def retrain_model(
    _: dict[str, Any] = Depends(get_current_user),
) -> ModelMetricsSchema:
    """Retrain the TF-IDF + LogisticRegression model and hot-reload into memory."""
    metrics = train_and_save_model()
    get_analyzer().reload()
    return ModelMetricsSchema(
        accuracy=metrics["accuracy"],
        f1_macro=metrics["f1_macro"],
        total_samples=metrics["total_samples"],
        classes=metrics["classes"],
        model_type=metrics["model_type"],
        trained_at=metrics["trained_at"],
    )
