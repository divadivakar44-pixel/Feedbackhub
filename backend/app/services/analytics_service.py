"""Aggregation queries for the dashboard and per-form analytics."""

import logging
from datetime import UTC, date, datetime, timedelta
from typing import Any

from sqlalchemy import case, func, select
from sqlalchemy.orm import Session

from app.exceptions import NotFoundError
from app.models import Form, Response
from app.schemas.analytics import (
    DailyCount,
    DashboardOverview,
    FormAnalytics,
    RatingBucket,
    RecentReview,
    SentimentSplit,
    SentimentTrendPoint,
)

logger = logging.getLogger(__name__)

RECENT_REVIEWS_LIMIT = 10
DEFAULT_ANALYTICS_DAYS = 30


def _label_value(label: Any) -> str | None:
    return None if label is None else getattr(label, "value", str(label))


def _split_from_rows(rows: Any) -> SentimentSplit:
    split = SentimentSplit()
    for label, count in rows:
        key = _label_value(label)
        if key in ("positive", "neutral", "negative"):
            setattr(split, key, int(count))
        else:
            split.unanalyzed += int(count)
    return split


def _round(value: Any) -> float | None:
    return None if value is None else round(float(value), 2)


def get_overview(db: Session, user_id: int) -> DashboardOverview:
    """Dashboard totals across all forms owned by the user."""
    now = datetime.now(UTC)
    d7, d30 = now - timedelta(days=7), now - timedelta(days=30)
    own_forms = select(Form.id).where(Form.user_id == user_id)

    total_forms = db.scalar(select(func.count(Form.id)).where(Form.user_id == user_id)) or 0

    totals = db.execute(
        select(
            func.count(Response.id),
            func.avg(Response.overall_rating),
            func.coalesce(func.sum(case((Response.submitted_at >= d7, 1), else_=0)), 0),
            func.coalesce(func.sum(case((Response.submitted_at >= d30, 1), else_=0)), 0),
        ).where(Response.form_id.in_(own_forms))
    ).one()

    sentiment_rows = db.execute(
        select(Response.sentiment_label, func.count(Response.id))
        .where(Response.form_id.in_(own_forms))
        .group_by(Response.sentiment_label)
    ).all()

    recent_rows = db.execute(
        select(Response, Form.title)
        .join(Form, Form.id == Response.form_id)
        .where(Form.user_id == user_id)
        .order_by(Response.submitted_at.desc(), Response.id.desc())
        .limit(RECENT_REVIEWS_LIMIT)
    ).all()
    recent = [
        RecentReview(
            id=r.id,
            form_id=r.form_id,
            form_title=title,
            respondent_name=r.respondent_name,
            overall_rating=r.overall_rating,
            sentiment_label=_label_value(r.sentiment_label),
            sentiment_summary=r.sentiment_summary,
            submitted_at=r.submitted_at,
        )
        for r, title in recent_rows
    ]

    return DashboardOverview(
        total_forms=int(total_forms),
        total_responses=int(totals[0]),
        average_rating=_round(totals[1]),
        sentiment_split=_split_from_rows(sentiment_rows),
        responses_last_7_days=int(totals[2]),
        responses_last_30_days=int(totals[3]),
        recent_reviews=recent,
    )


def _get_authorized_form(db: Session, form_id: int, user: Any) -> Form:
    form = db.get(Form, form_id)
    if form is None:
        raise NotFoundError("Form not found")
    if form.user_id != user.id and not getattr(user, "is_admin", False):
        raise NotFoundError("Form not found")
    return form


def _as_date(value: Any) -> date:
    if isinstance(value, datetime):
        return value.date()
    if isinstance(value, date):
        return value
    return date.fromisoformat(str(value)[:10])


def get_form_analytics(
    db: Session, form_id: int, user: Any, days: int = DEFAULT_ANALYTICS_DAYS
) -> FormAnalytics:
    """Per-form analytics; caller must own the form or be admin."""
    form = _get_authorized_form(db, form_id, user)
    since = datetime.now(UTC) - timedelta(days=days)
    day = func.date(Response.submitted_at)

    totals = db.execute(
        select(func.count(Response.id), func.avg(Response.overall_rating)).where(
            Response.form_id == form_id
        )
    ).one()

    sentiment_rows = db.execute(
        select(Response.sentiment_label, func.count(Response.id))
        .where(Response.form_id == form_id)
        .group_by(Response.sentiment_label)
    ).all()

    per_day = db.execute(
        select(day, func.count(Response.id))
        .where(Response.form_id == form_id, Response.submitted_at >= since)
        .group_by(day)
        .order_by(day)
    ).all()

    rating_rows = db.execute(
        select(Response.overall_rating, func.count(Response.id))
        .where(Response.form_id == form_id, Response.overall_rating.between(1, 5))
        .group_by(Response.overall_rating)
    ).all()
    rating_counts = {int(r): int(c) for r, c in rating_rows}

    trend_rows = db.execute(
        select(
            day,
            Response.sentiment_label,
            func.count(Response.id),
            func.avg(Response.sentiment_score),
        )
        .where(
            Response.form_id == form_id,
            Response.submitted_at >= since,
            Response.sentiment_label.is_not(None),
        )
        .group_by(day, Response.sentiment_label)
        .order_by(day)
    ).all()
    trend: dict[date, SentimentTrendPoint] = {}
    score_acc: dict[date, list[tuple[int, float]]] = {}
    for d_raw, label, count, avg_score in trend_rows:
        d = _as_date(d_raw)
        point = trend.setdefault(d, SentimentTrendPoint(date=d))
        key = _label_value(label)
        if key in ("positive", "neutral", "negative"):
            setattr(point, key, int(count))
        if avg_score is not None:
            score_acc.setdefault(d, []).append((int(count), float(avg_score)))
    for d, parts in score_acc.items():
        n = sum(c for c, _ in parts)
        trend[d].average_score = round(sum(c * s for c, s in parts) / n, 3) if n else None

    return FormAnalytics(
        form_id=form.id,
        form_title=form.title,
        total_responses=int(totals[0]),
        average_rating=_round(totals[1]),
        sentiment_split=_split_from_rows(sentiment_rows),
        responses_per_day=[DailyCount(date=_as_date(d), count=int(c)) for d, c in per_day],
        rating_distribution=[
            RatingBucket(rating=i, count=rating_counts.get(i, 0)) for i in range(1, 6)
        ],
        sentiment_trend=[trend[d] for d in sorted(trend)],
    )
