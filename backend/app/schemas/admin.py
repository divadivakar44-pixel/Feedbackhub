"""Admin module schemas."""

from datetime import datetime

from pydantic import BaseModel, ConfigDict, EmailStr


class AdminUserRead(BaseModel):
    """User as seen by admins (never includes password hash)."""

    model_config = ConfigDict(from_attributes=True)

    id: int
    email: EmailStr
    full_name: str | None = None
    is_active: bool
    is_verified: bool
    is_admin: bool
    oauth_provider: str | None = None
    created_at: datetime


class AdminUserUpdate(BaseModel):
    """Fields an admin may change; omitted fields are left untouched."""

    is_active: bool | None = None
    is_admin: bool | None = None
    is_verified: bool | None = None


class AdminUserList(BaseModel):
    items: list[AdminUserRead]
    total: int
    page: int
    page_size: int


class PlatformStats(BaseModel):
    total_users: int
    active_users: int
    total_forms: int
    total_responses: int
    responses_by_sentiment: dict[str, int]
