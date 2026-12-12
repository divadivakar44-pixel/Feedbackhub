"""Dashboard and analytics endpoints."""

from typing import Any

from fastapi import APIRouter, Depends, Query
from sqlalchemy.orm import Session

from app.dependencies import get_current_user, get_db
from app.schemas.analytics import DashboardOverview, FormAnalytics
from app.services import analytics_service

router = APIRouter(tags=["dashboard"])


@router.get("/dashboard/overview", response_model=DashboardOverview)
async def dashboard_overview(
    db: Session = Depends(get_db), current_user: Any = Depends(get_current_user)
) -> DashboardOverview:
    return analytics_service.get_overview(db, current_user.id)


@router.get("/forms/{form_id}/analytics", response_model=FormAnalytics)
async def form_analytics(
    form_id: int,
    days: int = Query(30, ge=1, le=365),
    db: Session = Depends(get_db),
    current_user: Any = Depends(get_current_user),
) -> FormAnalytics:
    return analytics_service.get_form_analytics(db, form_id, current_user, days)
