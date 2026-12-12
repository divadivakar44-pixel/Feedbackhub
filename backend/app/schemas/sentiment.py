"""Schemas for sentiment analysis endpoints."""

from pydantic import BaseModel, Field

from app.models.response import SentimentLabel


class SentimentResult(BaseModel):
    """Result of classifying one response. score is in [-1, 1] (-1 negative, +1 positive)."""

    label: SentimentLabel
    score: float = Field(ge=-1.0, le=1.0)
    summary: str = ""
    keywords: list[str] = Field(default_factory=list)


class ResponseSentimentOut(BaseModel):
    response_id: int
    sentiment_label: SentimentLabel | None = None
    sentiment_score: float | None = None
    sentiment_summary: str | None = None
    sentiment_keywords: list[str] | None = None
    analyzed: bool


class Theme(BaseModel):
    name: str
    description: str = ""
    sentiment: SentimentLabel = SentimentLabel.neutral


class ThemeSummary(BaseModel):
    """AI-generated themes across a form's free-text feedback."""

    themes: list[Theme] = Field(default_factory=list)
    keywords: list[str] = Field(default_factory=list)
    overview: str = ""


class SentimentCounts(BaseModel):
    positive: int = 0
    neutral: int = 0
    negative: int = 0
    unanalyzed: int = 0


class FormSentimentSummaryOut(BaseModel):
    form_id: int
    counts: SentimentCounts
    average_score: float | None = None
    themes: list[Theme] = Field(default_factory=list)
    keywords: list[str] = Field(default_factory=list)
    overview: str = ""
    ai_available: bool = True
