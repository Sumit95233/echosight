"""Protected FastAPI REST endpoints for EchoSight analysis, history, export, and ML ops."""

from __future__ import annotations

import csv
import io
import re
import uuid
from concurrent.futures import ThreadPoolExecutor
from datetime import datetime, timedelta, timezone
from typing import Any

import pandas as pd
from fastapi import APIRouter, Depends, File, HTTPException, Query, UploadFile, status
from fastapi.responses import StreamingResponse

from app.auth import get_current_user
from app.config import settings
from app.database import (
    delete_job,
    get_all_jobs,
    get_job_by_id,
    ping_db,
    save_analysis_job,
)
from app.ml import build_comparison, get_analyzer, reconstruct_dashboard_from_job
from app.ml.train import load_model_metrics, train_and_save_model
from app.schemas import (
    CompareRequest,
    CompareResponseSchema,
    CompareSideInput,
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


def _build_shortfall_notice(
    *,
    requested: int,
    actual: int,
    noun: str,
    scrape_mode: str,
) -> str | None:
    if actual >= requested:
        return None
    if scrape_mode == "live":
        return f"Requested {requested} {noun}, found {actual} available. Analyzed all {actual}."
    if requested > settings.MAX_SCRAPE_ITEMS:
        return f"Requested {requested} {noun}; server limit is {settings.MAX_SCRAPE_ITEMS}. Analyzed {actual}."
    return f"Requested {requested} {noun}; analyzed all {actual} available records."


def _persist_and_build_response(
    *,
    user_id: str,
    source_type: str,
    source_label: str,
    scrape_mode: str,
    raw_items: list[dict[str, Any]],
    requested_items: int | None = None,
    notice: str | None = None,
) -> DashboardResponseSchema:
    analyzer = get_analyzer()
    analytics = analyzer.analyze_batch(
        raw_items,
        source_type=source_type,
        source_label=source_label,
    )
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
        requested_items=requested_items,
        notice=notice,
        kpis=kpis,
        trends=analytics["trends"],
        top_positive_keywords=analytics["top_positive_keywords"],
        top_negative_keywords=analytics["top_negative_keywords"],
        emotion_breakdown=analytics["emotion_breakdown"],
        recommendation=analytics.get("recommendation"),
        items=analytics["items"],
    )


@router.get("/health")
def health_check(check_db: bool = Query(default=False)) -> dict[str, Any]:
    """Public endpoint checking API liveness, ML readiness, and active DB engine."""
    analyzer = get_analyzer()
    payload: dict[str, Any] = {
        "status": "ok",
        "app": "EchoSight",
        "model_ready": bool(analyzer.is_ready),
        "database": settings.db_backend,
    }
    if check_db:
        payload["db_ok"] = ping_db()
    return payload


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
            max_items=min(payload.max_items, settings.MAX_SCRAPE_ITEMS),
            use_demo_fallback=payload.use_demo_fallback,
        )
    except ValueError as exc:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=str(exc)) from exc

    if not raw_items:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail="Could not extract reviews from that URL. Enable demo fallback to preview.",
        )

    notice = _build_shortfall_notice(
        requested=payload.max_items,
        actual=len(raw_items),
        noun="reviews",
        scrape_mode=scrape_mode,
    )
    return _persist_and_build_response(
        user_id=current_user["id"],
        source_type="product_url",
        source_label=payload.url.strip(),
        scrape_mode=scrape_mode,
        raw_items=raw_items,
        requested_items=payload.max_items,
        notice=notice,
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
        max_items=min(payload.max_items, settings.MAX_SCRAPE_ITEMS),
        use_demo_fallback=payload.use_demo_fallback,
    )
    if not raw_items:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail="No social posts retrieved for that query.",
        )

    label = f"{query} ({payload.platform.strip().lower()})"
    notice = _build_shortfall_notice(
        requested=payload.max_items,
        actual=len(raw_items),
        noun="posts",
        scrape_mode=scrape_mode,
    )
    return _persist_and_build_response(
        user_id=current_user["id"],
        source_type="social_query",
        source_label=label,
        scrape_mode=scrape_mode,
        raw_items=raw_items,
        requested_items=payload.max_items,
        notice=notice,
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

    total_rows = int(len(df))
    csv_cap = settings.MAX_CSV_ROWS
    now = datetime.now(timezone.utc)
    raw_items: list[dict[str, Any]] = []
    for idx, row in enumerate(df.head(csv_cap).to_dict(orient="records")):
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

    csv_notice = None
    requested_rows = None
    if total_rows > csv_cap:
        requested_rows = total_rows
        csv_notice = f"CSV contained {total_rows} rows; analyzed the first {csv_cap} records."
    return _persist_and_build_response(
        user_id=current_user["id"],
        source_type="csv_upload",
        source_label=filename,
        scrape_mode="direct",
        raw_items=raw_items,
        requested_items=requested_rows,
        notice=csv_notice,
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
    try:
        metrics = train_and_save_model()
        get_analyzer().reload()
    except OSError as exc:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail=f"Model retraining storage unavailable: {exc}",
        ) from exc
    return ModelMetricsSchema(
        accuracy=metrics["accuracy"],
        f1_macro=metrics["f1_macro"],
        total_samples=metrics["total_samples"],
        classes=metrics["classes"],
        model_type=metrics["model_type"],
        trained_at=metrics["trained_at"],
    )


def _resolve_compare_side(
    *,
    side_name: str,
    side: CompareSideInput,
    user_id: str,
    save_new_jobs: bool,
) -> DashboardResponseSchema:
    if side.mode == "job":
        if not side.job_id or not side.job_id.strip():
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=f"{side_name}: Please select a saved report to compare.",
            )
        job = get_job_by_id(side.job_id.strip(), user_id=user_id)
        if job is None:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail=f"{side_name}: Saved report not found.",
            )
        return DashboardResponseSchema(**reconstruct_dashboard_from_job(job))

    limit = min(int(side.max_items), settings.MAX_SCRAPE_ITEMS)
    if side.mode == "product_url":
        url = side.value.strip()
        if not url:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=f"{side_name}: Please enter a product URL.",
            )
        try:
            raw_items, scrape_mode = scrape_product_reviews(
                url=url,
                max_items=limit,
                use_demo_fallback=side.use_demo_fallback,
            )
        except ValueError as exc:
            raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=f"{side_name}: {exc}") from exc
        if not raw_items:
            raise HTTPException(
                status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
                detail=f"{side_name}: No reviews extracted from that URL.",
            )
        source_type = "product_url"
        source_label = url
        noun = "reviews"
    elif side.mode == "social_query":
        query = side.value.strip()
        if not query:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=f"{side_name}: Please enter a keyword or hashtag.",
            )
        raw_items, scrape_mode = scrape_social_posts(
            query=query,
            platform=side.platform,
            max_items=limit,
            use_demo_fallback=side.use_demo_fallback,
        )
        if not raw_items:
            raise HTTPException(
                status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
                detail=f"{side_name}: No social posts retrieved for '{query}'.",
            )
        source_type = "social_query"
        source_label = f"{query} ({side.platform.strip().lower()})"
        noun = "posts"
    else:
        cleaned_lines = [line.strip() for line in side.texts if line and line.strip()]
        if not cleaned_lines:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=f"{side_name}: Paste at least one non-empty line to compare.",
            )
        cleaned_lines = cleaned_lines[: settings.MAX_CSV_ROWS]
        today = datetime.now(timezone.utc).strftime("%Y-%m-%d")
        raw_items = [
            {"raw_text": txt, "author": f"Entry #{idx + 1}", "item_date": today, "rating": None}
            for idx, txt in enumerate(cleaned_lines)
        ]
        scrape_mode = "direct"
        source_type = "raw_text"
        source_label = side.value.strip() or f"{side_name} Text Batch"
        noun = "entries"

    notice = _build_shortfall_notice(
        requested=side.max_items if side.mode != "raw_text" else len(raw_items),
        actual=len(raw_items),
        noun=noun,
        scrape_mode=scrape_mode,
    )
    if save_new_jobs:
        return _persist_and_build_response(
            user_id=user_id,
            source_type=source_type,
            source_label=source_label,
            scrape_mode=scrape_mode,
            raw_items=raw_items,
            requested_items=side.max_items if side.mode != "raw_text" else len(raw_items),
            notice=notice,
        )

    analyzer = get_analyzer()
    analytics = analyzer.analyze_batch(raw_items, source_type=source_type, source_label=source_label)
    return DashboardResponseSchema(
        job_id=str(uuid.uuid4()),
        source_type=source_type,
        source_label=source_label,
        created_at=datetime.now(timezone.utc).isoformat(),
        scrape_mode=scrape_mode,
        requested_items=side.max_items if side.mode != "raw_text" else len(raw_items),
        notice=notice,
        kpis=analytics["kpis"],
        trends=analytics["trends"],
        top_positive_keywords=analytics["top_positive_keywords"],
        top_negative_keywords=analytics["top_negative_keywords"],
        emotion_breakdown=analytics["emotion_breakdown"],
        recommendation=analytics.get("recommendation"),
        items=analytics["items"],
    )


@router.post("/compare", response_model=CompareResponseSchema)
def compare_entities(
    payload: CompareRequest,
    current_user: dict[str, Any] = Depends(get_current_user),
) -> CompareResponseSchema:
    """Compare two products, social topics, text batches, or saved reports head-to-head."""
    user_id = current_user["id"]
    with ThreadPoolExecutor(max_workers=2) as pool:
        fut_left = pool.submit(
            _resolve_compare_side,
            side_name="Contender A",
            side=payload.left,
            user_id=user_id,
            save_new_jobs=payload.save_new_jobs,
        )
        fut_right = pool.submit(
            _resolve_compare_side,
            side_name="Contender B",
            side=payload.right,
            user_id=user_id,
            save_new_jobs=payload.save_new_jobs,
        )
        left_res = fut_left.result()
        right_res = fut_right.result()

    comparison = build_comparison(
        left_res.model_dump(),
        right_res.model_dump(),
        left_label=payload.left.label,
        right_label=payload.right.label,
    )
    return CompareResponseSchema(left=left_res, right=right_res, comparison=comparison)
