"""Pydantic v2 schemas for User endpoints."""

from __future__ import annotations

import uuid
from datetime import datetime
from typing import Optional

from pydantic import BaseModel, EmailStr, Field

from app.models.user import GenderEnum, VehicleCategoryEnum


# ── User ──────────────────────────────────────────────────────────────────────

class UserBase(BaseModel):
    name: str = Field(..., min_length=1, max_length=100)
    email: Optional[EmailStr] = None
    gender: Optional[GenderEnum] = None
    profile_photo_url: Optional[str] = None
    home_address: Optional[str] = None
    work_address: Optional[str] = None
    preferred_vehicle: Optional[VehicleCategoryEnum] = None
    fcm_token: Optional[str] = None


class UserCreate(UserBase):
    firebase_uid: str
    phone: str = Field(..., min_length=10, max_length=15)


class UserUpdate(BaseModel):
    name: Optional[str] = Field(None, min_length=1, max_length=100)
    email: Optional[EmailStr] = None
    gender: Optional[GenderEnum] = None
    profile_photo_url: Optional[str] = None
    home_address: Optional[str] = None
    work_address: Optional[str] = None
    preferred_vehicle: Optional[VehicleCategoryEnum] = None
    fcm_token: Optional[str] = None


class UserResponse(UserBase):
    id: uuid.UUID
    phone: str
    firebase_uid: str
    avg_rating: float
    total_rides: int
    total_savings_inr: float
    is_active: bool
    is_verified: bool
    created_at: datetime
    updated_at: datetime

    model_config = {"from_attributes": True}


class UserPublicResponse(BaseModel):
    """Minimal public profile — no PII."""

    id: uuid.UUID
    name: str
    gender: Optional[GenderEnum] = None
    profile_photo_url: Optional[str] = None
    avg_rating: float
    total_rides: int
    is_verified: bool

    model_config = {"from_attributes": True}


# ── Trusted Contact ───────────────────────────────────────────────────────────

class TrustedContactCreate(BaseModel):
    name: str = Field(..., min_length=1, max_length=100)
    phone: str = Field(..., min_length=10, max_length=15)
    relationship: Optional[str] = Field(None, max_length=50)


class TrustedContactResponse(TrustedContactCreate):
    id: uuid.UUID
    user_id: uuid.UUID
    created_at: datetime

    model_config = {"from_attributes": True}


# ── Scheduled Commute ─────────────────────────────────────────────────────────

class ScheduledCommuteCreate(BaseModel):
    pickup_lat: float
    pickup_lng: float
    pickup_address: Optional[str] = None
    destination_lat: float
    destination_lng: float
    destination_address: Optional[str] = None
    vehicle_category: VehicleCategoryEnum
    departure_time: str = Field(..., pattern=r"^\d{2}:\d{2}$")
    days_of_week: list[str]
    is_active: bool = True


class ScheduledCommuteResponse(ScheduledCommuteCreate):
    id: uuid.UUID
    user_id: uuid.UUID
    created_at: datetime

    model_config = {"from_attributes": True}
