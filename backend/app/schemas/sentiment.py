"""Pydantic v2 request and response schemas for EchoSight."""

from __future__ import annotations

from typing import Literal

from pydantic import BaseModel, Field


class ProductScrapeRequest(BaseModel):
    url: str = Field(..., min_length=4, max_length=1000)
    max_items: int = Field(default=50, ge=5, le=200)
    use_demo_fallback: bool = Field(default=True)


class SocialScrapeRequest(BaseModel):
    query: str = Field(..., min_length=1, max_length=200)
    platform: str = Field(default="reddit", max_length=40)
    max_items: int = Field(default=50, ge=5, le=200)
    use_demo_fallback: bool = Field(default=True)


class RawTextRequest(BaseModel):
    title: str = Field(default="Custom Text Analysis", max_length=200)
    texts: list[str] = Field(..., min_length=1, max_length=1000)


class AnalyzedItemSchema(BaseModel):
    id: int | None = None
    author: str = "Anonymous"
    raw_text: str
    sentiment: Literal["Positive", "Neutral", "Negative"]
    confidence: float = Field(..., ge=0.0, le=1.0)
    vader_compound: float = Field(..., ge=-1.0, le=1.0)
    ml_probability: float = Field(..., ge=0.0, le=1.0)
    emotion_tag: str
    item_date: str
    rating: float | None = Field(default=None, ge=1.0, le=5.0)
    keywords: list[str] = Field(default_factory=list)


class TrendPointSchema(BaseModel):
    date: str
    positive: int
    neutral: int
    negative: int
    avg_score: float
    total: int


class KeywordStatSchema(BaseModel):
    keyword: str
    count: int
    sentiment: Literal["Positive", "Negative", "Neutral"]


class KpiSummarySchema(BaseModel):
    total_items: int
    positive_count: int
    neutral_count: int
    negative_count: int
    positive_pct: float
    neutral_pct: float
    negative_pct: float
    avg_compound: float
    net_sentiment_score: float


class DashboardResponseSchema(BaseModel):
    job_id: str
    source_type: str
    source_label: str
    created_at: str
    scrape_mode: Literal["live", "fallback_demo", "direct"]
    requested_items: int | None = None
    notice: str | None = None
    kpis: KpiSummarySchema
    trends: list[TrendPointSchema]
    top_positive_keywords: list[KeywordStatSchema]
    top_negative_keywords: list[KeywordStatSchema]
    emotion_breakdown: dict[str, int]
    items: list[AnalyzedItemSchema]


class JobSummarySchema(BaseModel):
    id: str
    source_type: str
    source_label: str
    scrape_mode: str = "direct"
    total_items: int
    positive_count: int
    neutral_count: int
    negative_count: int
    avg_compound: float
    net_sentiment_score: float
    model_used: str
    created_at: str


class ModelMetricsSchema(BaseModel):
    accuracy: float
    f1_macro: float
    total_samples: int
    classes: list[str]
    model_type: str
    trained_at: str | None = None
