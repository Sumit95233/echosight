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
    "SignupRequest",
    "SocialScrapeRequest",
    "TrendPointSchema",
    "UserResponse",
]
