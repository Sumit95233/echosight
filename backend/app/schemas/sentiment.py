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


class RecommendationPointSchema(BaseModel):
    title: str
    detail: str
    mentions: int
    share_pct: float
    quote: str


class RecommendationSchema(BaseModel):
    verdict: str
    action_label: str
    tone: Literal["positive", "neutral", "negative"]
    decision_score: int = Field(..., ge=0, le=100)
    reliability: str
    avg_rating: float | None = None
    headline: str
    summary: str
    advantages: list[RecommendationPointSchema] = Field(default_factory=list)
    disadvantages: list[RecommendationPointSchema] = Field(default_factory=list)
    best_for: list[str] = Field(default_factory=list)
    skip_if: list[str] = Field(default_factory=list)
    buyer_tips: list[str] = Field(default_factory=list)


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
    recommendation: RecommendationSchema | None = None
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


class CompareSideInput(BaseModel):
    mode: Literal["job", "product_url", "social_query", "raw_text"]
    job_id: str | None = Field(default=None, max_length=120)
    value: str = Field(default="", max_length=1000)
    platform: str = Field(default="reddit", max_length=40)
    texts: list[str] = Field(default_factory=list, max_length=1000)
    max_items: int = Field(default=50, ge=5, le=200)
    use_demo_fallback: bool = Field(default=True)
    label: str | None = Field(default=None, max_length=80)


class CompareRequest(BaseModel):
    left: CompareSideInput
    right: CompareSideInput
    save_new_jobs: bool = Field(default=True)


class CompareMetricDeltaSchema(BaseModel):
    key: str
    label: str
    unit: str = ""
    left_value: float | None = None
    right_value: float | None = None
    delta: float | None = None
    winner: Literal["left", "right", "tie"]
    higher_is_better: bool = True


class CompareVerdictSchema(BaseModel):
    winner: Literal["left", "right", "tie"]
    winner_label: str
    margin_points: int
    headline: str
    summary: str
    confidence_note: str
    left_edge: list[str] = Field(default_factory=list)
    right_edge: list[str] = Field(default_factory=list)
    shared_strengths: list[str] = Field(default_factory=list)
    shared_risks: list[str] = Field(default_factory=list)
    choose_left_if: str
    choose_right_if: str
    metrics: list[CompareMetricDeltaSchema] = Field(default_factory=list)
    left_unique_keywords: list[str] = Field(default_factory=list)
    right_unique_keywords: list[str] = Field(default_factory=list)


class CompareResponseSchema(BaseModel):
    left: DashboardResponseSchema
    right: DashboardResponseSchema
    comparison: CompareVerdictSchema
