"""Pydantic models for sentiment analysis requests, responses, and history."""

from __future__ import annotations

from datetime import datetime
from typing import Literal, Optional

from pydantic import BaseModel, Field

SentimentLabel = Literal["positive", "neutral", "negative"]
SourceType = Literal["auto", "product", "social", "text", "sample"]
DataOrigin = Literal["live", "fallback_demo", "manual", "sample"]


class AnalyzeRequest(BaseModel):
    """Input payload for analyzing a product URL, social topic, or pasted reviews."""

    target: str = Field(
        default="",
        max_length=500,
        description="Product URL, social topic query, or label for pasted reviews.",
    )
    source_type: SourceType = Field(
        default="auto",
        description="Ingestion mode: auto, product, social, text, or sample.",
    )
    texts: Optional[list[str]] = Field(
        default=None,
        description="Optional list of raw review strings when source_type='text'.",
    )
    max_items: int = Field(
        default=30,
        ge=5,
        le=100,
        description="Maximum number of reviews/comments to analyze.",
    )


class AnalyzeTextRequest(BaseModel):
    """Payload for quick single-text sentiment scoring."""

    text: str = Field(..., min_length=2, max_length=4000)


class SinglePredictionResponse(BaseModel):
    """Prediction output for a single piece of text."""

    text: str
    cleaned_text: str
    sentiment: SentimentLabel
    confidence: float = Field(..., ge=0.0, le=1.0)
    probabilities: dict[str, float]
    keywords: list[str]


class ReviewItem(BaseModel):
    """Analyzed review or social comment record."""

    id: Optional[int] = None
    text: str
    author: str = "Anonymous"
    rating: Optional[float] = Field(default=None, ge=0.0, le=5.0)
    source: str = "unknown"
    date: str
    sentiment: SentimentLabel
    confidence: float = Field(..., ge=0.0, le=1.0)
    keywords: list[str] = Field(default_factory=list)


class KpiSummary(BaseModel):
    """Executive KPI metrics for an analysis run."""

    total_reviews: int
    positive_count: int
    neutral_count: int
    negative_count: int
    positive_pct: float
    neutral_pct: float
    negative_pct: float
    avg_confidence: float
    sentiment_score: float = Field(
        ...,
        description="Net sentiment index ranging from -100 (all negative) to +100 (all positive).",
    )


class DistributionItem(BaseModel):
    """Pie/donut chart slice representing a sentiment class."""

    name: str
    sentiment: SentimentLabel
    value: int
    percentage: float


class TrendPoint(BaseModel):
    """Daily sentiment counts for trend visualization."""

    date: str
    positive: int
    neutral: int
    negative: int
    total: int


class KeywordItem(BaseModel):
    """Keyword frequency and dominant sentiment class."""

    keyword: str
    count: int
    sentiment: SentimentLabel


class AnalysisResponse(BaseModel):
    """Full analytics response returned for live or saved runs."""

    id: Optional[int] = None
    target: str
    source_type: str
    data_origin: DataOrigin
    notice: Optional[str] = None
    created_at: datetime
    kpis: KpiSummary
    distribution: list[DistributionItem]
    trend: list[TrendPoint]
    top_keywords: list[KeywordItem]
    reviews: list[ReviewItem]


class HistoryItem(BaseModel):
    """Compact summary entry for the history list view."""

    id: int
    target: str
    source_type: str
    data_origin: str
    total_reviews: int
    positive_pct: float
    neutral_pct: float
    negative_pct: float
    sentiment_score: float
    avg_confidence: float
    created_at: datetime


class HealthResponse(BaseModel):
    """Backend health check status."""

    status: str
    app_name: str
    version: str
    model_loaded: bool
    database_ready: bool
