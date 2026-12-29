"""Pydantic schema exports for EchoSight API."""

from .auth import (
    AuthResponse,
    LoginRequest,
    LogoutResponse,
    SignupRequest,
    UserResponse,
)
from .sentiment import (
    AnalyzedItemSchema,
    DashboardResponseSchema,
    JobSummarySchema,
    KeywordStatSchema,
    KpiSummarySchema,
    ModelMetricsSchema,
    ProductScrapeRequest,
    RawTextRequest,
    RecommendationPointSchema,
    RecommendationSchema,
    SocialScrapeRequest,
    TrendPointSchema,
)

__all__ = [
    "AnalyzedItemSchema",
    "AuthResponse",
    "DashboardResponseSchema",
    "JobSummarySchema",
    "KeywordStatSchema",
    "KpiSummarySchema",
    "LoginRequest",
    "LogoutResponse",
    "ModelMetricsSchema",
    "ProductScrapeRequest",
    "RawTextRequest",
    "RecommendationPointSchema",
    "RecommendationSchema",
    "SignupRequest",
    "SocialScrapeRequest",
    "TrendPointSchema",
    "UserResponse",
]
