"""Pydantic schemas for the responses (reviews) module."""

from datetime import datetime
from typing import Any

from pydantic import BaseModel, ConfigDict, EmailStr, Field, field_validator

from app.models.form import QuestionType
from app.models.response import SentimentLabel

MAX_ANSWER_LENGTH = 5000


class PublicQuestion(BaseModel):
    """Question as shown to respondents."""

    model_config = ConfigDict(from_attributes=True)

    id: int
    text: str
    type: QuestionType
    options: list[str] | None = None
    required: bool
    position: int


class PublicFormRead(BaseModel):
    """Public form payload. Intentionally excludes owner information."""

    model_config = ConfigDict(from_attributes=True)

    title: str
    description: str | None = None
    slug: str
    questions: list[PublicQuestion]


class AnswerSubmit(BaseModel):
    """A single answer in a submission."""

    question_id: int
    value: str | int | bool | None = None

    @field_validator("value")
    @classmethod
    def _cap_string_length(cls, v: str | int | bool | None) -> str | int | bool | None:
        if isinstance(v, str) and len(v) > MAX_ANSWER_LENGTH:
            raise ValueError(f"Answer must be at most {MAX_ANSWER_LENGTH} characters")
        return v


class ResponseSubmit(BaseModel):
    """Public feedback submission."""

    respondent_name: str | None = Field(default=None, max_length=100)
    respondent_email: EmailStr | None = None
    answers: list[AnswerSubmit] = Field(max_length=100)


class SubmissionResult(BaseModel):
    """Acknowledgement returned after a public submission."""

    id: int
    message: str = "Thank you for your feedback"


class AnswerRead(BaseModel):
    """Stored answer with its question context."""

    question_id: int
    question_text: str
    question_type: QuestionType
    value: Any | None = None


class ResponseListItem(BaseModel):
    """Summary row for response lists."""

    model_config = ConfigDict(from_attributes=True)

    id: int
    form_id: int
    submitted_at: datetime
    respondent_name: str | None = None
    respondent_email: str | None = None
    overall_rating: int | None = None
    sentiment_label: SentimentLabel | None = None
    sentiment_score: float | None = None


class ResponseRead(ResponseListItem):
    """Full response detail."""

    sentiment_summary: str | None = None
    sentiment_keywords: list[str] | None = None
    answers: list[AnswerRead] = []


class ResponseFilters(BaseModel):
    """Filters for listing/exporting responses."""

    rating: int | None = Field(default=None, ge=1, le=5)
    sentiment: SentimentLabel | None = None
    date_from: datetime | None = None
    date_to: datetime | None = None


class ResponseListPage(BaseModel):
    """Paginated list of responses."""

    items: list[ResponseListItem]
    total: int
    page: int
    page_size: int
