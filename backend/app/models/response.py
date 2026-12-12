"""Response and Answer models."""

import enum
from datetime import datetime
from typing import Any

from sqlalchemy import JSON, DateTime, Enum, Float, ForeignKey, Index, Integer, String, Text
from sqlalchemy.orm import Mapped, mapped_column, relationship
from sqlalchemy.sql import func

from app.models.base import Base


class SentimentLabel(str, enum.Enum):
    positive = "positive"
    neutral = "neutral"
    negative = "negative"


class Response(Base):
    __tablename__ = "responses"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    form_id: Mapped[int] = mapped_column(ForeignKey("forms.id", ondelete="CASCADE"), nullable=False)
    submitted_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=func.now(), nullable=False
    )
    respondent_name: Mapped[str | None] = mapped_column(String(100), nullable=True)
    respondent_email: Mapped[str | None] = mapped_column(String(255), nullable=True)
    overall_rating: Mapped[int | None] = mapped_column(Integer, nullable=True)
    sentiment_label: Mapped[SentimentLabel | None] = mapped_column(
        Enum(SentimentLabel, name="sentiment_label"), nullable=True
    )
    sentiment_score: Mapped[float | None] = mapped_column(Float, nullable=True)
    sentiment_summary: Mapped[str | None] = mapped_column(Text, nullable=True)
    sentiment_keywords: Mapped[Any | None] = mapped_column(JSON, nullable=True)

    form: Mapped["Form"] = relationship("Form", back_populates="responses")  # noqa: F821
    answers: Mapped[list["Answer"]] = relationship(
        "Answer", back_populates="response", cascade="all, delete-orphan", passive_deletes=True
    )

    __table_args__ = (
        Index("ix_responses_form_id_submitted_at", "form_id", "submitted_at"),
        Index("ix_responses_form_id_sentiment_label", "form_id", "sentiment_label"),
    )


class Answer(Base):
    __tablename__ = "answers"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    response_id: Mapped[int] = mapped_column(
        ForeignKey("responses.id", ondelete="CASCADE"), nullable=False, index=True
    )
    question_id: Mapped[int] = mapped_column(
        ForeignKey("questions.id", ondelete="CASCADE"), nullable=False, index=True
    )
    value: Mapped[Any | None] = mapped_column(JSON, nullable=True)

    response: Mapped["Response"] = relationship("Response", back_populates="answers")
    question: Mapped["Question"] = relationship("Question", back_populates="answers")  # noqa: F821
