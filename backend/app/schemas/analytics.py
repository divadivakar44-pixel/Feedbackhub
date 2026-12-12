"""Schemas for dashboard and analytics endpoints."""

from datetime import date, datetime

from pydantic import BaseModel, ConfigDict


class SentimentSplit(BaseModel):
    positive: int = 0
    neutral: int = 0
    negative: int = 0
    unanalyzed: int = 0


class RecentReview(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    form_id: int
    form_title: str
    respondent_name: str | None = None
    overall_rating: int | None = None
    sentiment_label: str | None = None
    sentiment_summary: str | None = None
    submitted_at: datetime


class DashboardOverview(BaseModel):
    total_forms: int
    total_responses: int
    average_rating: float | None
    sentiment_split: SentimentSplit
    responses_last_7_days: int
    responses_last_30_days: int
    recent_reviews: list[RecentReview]


class DailyCount(BaseModel):
    date: date
    count: int


class RatingBucket(BaseModel):
    rating: int
    count: int


class SentimentTrendPoint(BaseModel):
    date: date
    positive: int = 0
    neutral: int = 0
    negative: int = 0
    average_score: float | None = None


class FormAnalytics(BaseModel):
    form_id: int
    form_title: str
    total_responses: int
    average_rating: float | None
    sentiment_split: SentimentSplit
    responses_per_day: list[DailyCount]
    rating_distribution: list[RatingBucket]
    sentiment_trend: list[SentimentTrendPoint]
