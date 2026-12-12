"""Pydantic schemas for forms and questions."""

from datetime import datetime
from typing import Any

from pydantic import BaseModel, ConfigDict, Field, field_validator, model_validator

from app.models.form import QuestionType

MAX_QUESTIONS = 50
MAX_OPTIONS = 20


class QuestionCreate(BaseModel):
    """Question payload used on form create/update.

    ``id`` is optional: on update, a question carrying the id of an existing question of the
    same form is updated in place (preserving its answers); questions without it are inserted.
    """

    id: int | None = None
    text: str = Field(min_length=1, max_length=500)
    type: QuestionType
    options: list[str] | None = None
    required: bool = True

    @field_validator("text")
    @classmethod
    def _strip_text(cls, v: str) -> str:
        v = v.strip()
        if not v:
            raise ValueError("Question text must not be blank")
        return v

    @model_validator(mode="after")
    def _validate_options(self) -> "QuestionCreate":
        if self.type == QuestionType.multiple_choice:
            opts = [o.strip() for o in (self.options or []) if o and o.strip()]
            if len(opts) < 2:
                raise ValueError("multiple_choice questions require at least 2 options")
            if len(opts) > MAX_OPTIONS:
                raise ValueError(f"At most {MAX_OPTIONS} options are allowed")
            if any(len(o) > 200 for o in opts):
                raise ValueError("Options must be at most 200 characters")
            if len(set(opts)) != len(opts):
                raise ValueError("Options must be unique")
            self.options = opts
        else:
            self.options = None
        return self


class FormCreate(BaseModel):
    """Payload to create a form with its questions."""

    title: str = Field(min_length=1, max_length=200)
    description: str | None = Field(default=None, max_length=2000)
    is_active: bool = True
    questions: list[QuestionCreate] = Field(default_factory=list, max_length=MAX_QUESTIONS)

    @field_validator("title")
    @classmethod
    def _strip_title(cls, v: str) -> str:
        v = v.strip()
        if not v:
            raise ValueError("Title must not be blank")
        return v


class FormUpdate(FormCreate):
    """Payload to replace a form's fields and questions (PUT semantics).

    ``is_active`` is optional here: ``None`` leaves the current status unchanged.
    """

    is_active: bool | None = None  # type: ignore[assignment]


class FormStatusUpdate(BaseModel):
    """Payload for PATCH /forms/{id}/status."""

    is_active: bool


class QuestionRead(BaseModel):
    """Question as returned by the API."""

    model_config = ConfigDict(from_attributes=True)

    id: int
    text: str
    type: QuestionType
    options: Any | None = None
    required: bool
    position: int


class FormRead(BaseModel):
    """Full form detail."""

    model_config = ConfigDict(from_attributes=True)

    id: int
    user_id: int
    title: str
    description: str | None = None
    slug: str
    is_active: bool
    created_at: datetime
    updated_at: datetime | None = None
    questions: list[QuestionRead] = Field(default_factory=list)


class FormListItem(BaseModel):
    """Compact form representation for list views."""

    model_config = ConfigDict(from_attributes=True)

    id: int
    title: str
    description: str | None = None
    slug: str
    is_active: bool
    created_at: datetime
    question_count: int = 0
    response_count: int = 0
