"""Pydantic v2 schemas for Journey endpoints."""

from __future__ import annotations

import uuid
from datetime import datetime
from typing import Optional

from pydantic import BaseModel, Field

from app.models.journey import JourneyStatusEnum
from app.models.user import VehicleCategoryEnum


class JourneyCreate(BaseModel):
    pickup_lat: float = Field(..., ge=-90, le=90)
    pickup_lng: float = Field(..., ge=-180, le=180)
    pickup_address: Optional[str] = None
    destination_lat: float = Field(..., ge=-90, le=90)
    destination_lng: float = Field(..., ge=-180, le=180)
    destination_address: Optional[str] = None
    vehicle_category: VehicleCategoryEnum
    seats_available: int = Field(1, ge=1, le=6)
    departure_time: datetime
    flexible_minutes: int = Field(10, ge=0, le=60)
    notes: Optional[str] = None


class JourneyUpdate(BaseModel):
    seats_available: Optional[int] = Field(None, ge=1, le=6)
    departure_time: Optional[datetime] = None
    flexible_minutes: Optional[int] = Field(None, ge=0, le=60)
    notes: Optional[str] = None
    status: Optional[JourneyStatusEnum] = None


class JourneyResponse(BaseModel):
    id: uuid.UUID
    user_id: uuid.UUID
    pickup_lat: float
    pickup_lng: float
    pickup_address: Optional[str] = None
    destination_lat: float
    destination_lng: float
    destination_address: Optional[str] = None
    vehicle_category: VehicleCategoryEnum
    seats_available: int
    departure_time: datetime
    flexible_minutes: int
    status: JourneyStatusEnum
    notes: Optional[str] = None
    route_distance_km: Optional[float] = None
    route_duration_min: Optional[float] = None
    solo_fare_estimate_inr: Optional[float] = None
    created_at: datetime
    updated_at: datetime

    model_config = {"from_attributes": True}
