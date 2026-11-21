"""Pydantic v2 schemas for Match, Group, Fare, Chat, Safety, Savings."""

from __future__ import annotations

import uuid
from datetime import datetime
from typing import Optional

from pydantic import BaseModel, Field

from app.models.match import MatchStatusEnum
from app.models.group import GroupStatusEnum, MemberRoleEnum, MemberStatusEnum
from app.models.fare import SettlementStatusEnum
from app.models.safety import ReportReasonEnum
from app.models.communication import MessageTypeEnum, NotificationTypeEnum


# ── Match ─────────────────────────────────────────────────────────────────────

class MatchResponse(BaseModel):
    id: uuid.UUID
    journey_a_id: uuid.UUID
    journey_b_id: uuid.UUID
    score_pickup: float
    score_destination: float
    score_route: float
    score_time: float
    score_savings: float
    match_score: float
    pickup_distance_km: float
    destination_distance_km: float
    shared_distance_km: Optional[float] = None
    time_gap_minutes: float
    estimated_detour_minutes: Optional[float] = None
    shared_fare_per_person_inr: Optional[float] = None
    status: MatchStatusEnum
    expires_at: Optional[datetime] = None
    created_at: datetime

    model_config = {"from_attributes": True}


class DiscoverMatchesRequest(BaseModel):
    journey_id: uuid.UUID


# ── Group ─────────────────────────────────────────────────────────────────────

class GroupCreate(BaseModel):
    match_id: Optional[uuid.UUID] = None
    name: Optional[str] = Field(None, max_length=100)
    max_members: int = Field(4, ge=2, le=6)


class GroupResponse(BaseModel):
    id: uuid.UUID
    name: Optional[str] = None
    match_id: Optional[uuid.UUID] = None
    status: GroupStatusEnum
    max_members: int
    created_at: datetime
    updated_at: datetime

    model_config = {"from_attributes": True}


class MemberResponse(BaseModel):
    id: uuid.UUID
    group_id: uuid.UUID
    user_id: uuid.UUID
    journey_id: Optional[uuid.UUID] = None
    role: MemberRoleEnum
    status: MemberStatusEnum
    joined_at: datetime

    model_config = {"from_attributes": True}


# ── Fare ──────────────────────────────────────────────────────────────────────

class FareEstimateResponse(BaseModel):
    id: uuid.UUID
    group_id: uuid.UUID
    total_distance_km: float
    solo_fare_inr: float
    shared_fare_per_person_inr: float
    num_members: int
    savings_per_person_inr: float
    savings_pct: float
    created_at: datetime

    model_config = {"from_attributes": True}


class FareSettlementCreate(BaseModel):
    actual_distance_km: Optional[float] = None
    payment_method: Optional[str] = Field(None, max_length=50)


class FareSettlementResponse(BaseModel):
    id: uuid.UUID
    group_id: uuid.UUID
    user_id: uuid.UUID
    amount_inr: float
    actual_distance_km: Optional[float] = None
    payment_method: Optional[str] = None
    status: SettlementStatusEnum
    settled_at: Optional[datetime] = None
    created_at: datetime

    model_config = {"from_attributes": True}


class FareBreakdownItem(BaseModel):
    user_id: uuid.UUID
    name: str
    amount_inr: float
    distance_share_km: float


class FareBreakdownResponse(BaseModel):
    group_id: uuid.UUID
    total_distance_km: float
    total_fare_inr: float
    per_person_base_inr: float
    breakdown: list[FareBreakdownItem]


# ── Chat ──────────────────────────────────────────────────────────────────────

class MessageCreate(BaseModel):
    content: str = Field(..., min_length=1, max_length=2000)
    message_type: MessageTypeEnum = MessageTypeEnum.text
    media_url: Optional[str] = None


class MessageResponse(BaseModel):
    id: uuid.UUID
    group_id: uuid.UUID
    sender_id: uuid.UUID
    message_type: MessageTypeEnum
    content: str
    media_url: Optional[str] = None
    is_deleted: bool
    created_at: datetime

    model_config = {"from_attributes": True}


# ── Safety ────────────────────────────────────────────────────────────────────

class RatingCreate(BaseModel):
    group_id: uuid.UUID
    ratee_id: uuid.UUID
    score: int = Field(..., ge=1, le=5)
    comment: Optional[str] = Field(None, max_length=500)


class RatingResponse(BaseModel):
    id: uuid.UUID
    group_id: uuid.UUID
    rater_id: uuid.UUID
    ratee_id: uuid.UUID
    score: int
    comment: Optional[str] = None
    created_at: datetime

    model_config = {"from_attributes": True}


class ReportCreate(BaseModel):
    reported_id: uuid.UUID
    group_id: Optional[uuid.UUID] = None
    reason: ReportReasonEnum
    description: Optional[str] = Field(None, max_length=1000)


class ReportResponse(BaseModel):
    id: uuid.UUID
    reporter_id: uuid.UUID
    reported_id: uuid.UUID
    group_id: Optional[uuid.UUID] = None
    reason: ReportReasonEnum
    description: Optional[str] = None
    is_resolved: bool
    created_at: datetime

    model_config = {"from_attributes": True}


class SOSRequest(BaseModel):
    group_id: Optional[uuid.UUID] = None
    lat: Optional[float] = None
    lng: Optional[float] = None
    message: Optional[str] = Field(None, max_length=500)


# ── Savings ───────────────────────────────────────────────────────────────────

class SavingsSummaryResponse(BaseModel):
    user_id: uuid.UUID
    total_rides: int
    total_savings_inr: float
    avg_savings_per_ride_inr: float
    total_distance_shared_km: float
    co2_saved_kg: float  # rough estimate


class SavingsHistoryItem(BaseModel):
    group_id: uuid.UUID
    date: datetime
    savings_inr: float
    shared_distance_km: float
    num_co_riders: int


# ── Notification ──────────────────────────────────────────────────────────────

class NotificationResponse(BaseModel):
    id: uuid.UUID
    user_id: uuid.UUID
    notification_type: NotificationTypeEnum
    title: str
    body: str
    data: Optional[str] = None
    is_read: bool
    sent_at: Optional[datetime] = None
    created_at: datetime

    model_config = {"from_attributes": True}


# ── Community ─────────────────────────────────────────────────────────────────

class CommunityCreate(BaseModel):
    name: str = Field(..., min_length=2, max_length=200)
    description: Optional[str] = None
    community_type: str = Field(default="corporate")  # residential, corporate, educational, other
    invite_code: Optional[str] = None
    is_public: bool = False


class CommunityResponse(BaseModel):
    id: uuid.UUID
    name: str
    description: Optional[str] = None
    community_type: str
    invite_code: Optional[str] = None
    is_public: bool
    member_count: int
    created_at: datetime

    model_config = {"from_attributes": True}


class CommunityJoinRequest(BaseModel):
    invite_code: Optional[str] = None


# ── Commute ───────────────────────────────────────────────────────────────────

class CommuteCreate(BaseModel):
    pickup_lat: float
    pickup_lng: float
    pickup_address: Optional[str] = None
    destination_lat: float
    destination_lng: float
    destination_address: Optional[str] = None
    vehicle_category: str = "cab"
    departure_time: str = Field(..., pattern=r"^\d{2}:\d{2}$")
    days_of_week: str = "monday,tuesday,wednesday,thursday,friday"


class CommuteResponse(BaseModel):
    id: uuid.UUID
    user_id: uuid.UUID
    pickup_lat: float
    pickup_lng: float
    pickup_address: Optional[str] = None
    destination_lat: float
    destination_lng: float
    destination_address: Optional[str] = None
    vehicle_category: str
    departure_time: str
    days_of_week: str
    is_active: bool
    created_at: datetime

    model_config = {"from_attributes": True}


# ── Auth ──────────────────────────────────────────────────────────────────────

class SendOTPRequest(BaseModel):
    phone: str = Field(..., min_length=10, max_length=15)


class OpenSourceLoginRequest(BaseModel):
    phone: str = Field(..., min_length=10, max_length=15)
    name: Optional[str] = "Commuter"
    otp_code: Optional[str] = "123456"


class VerifyOTPRequest(BaseModel):
    firebase_id_token: str
    name: str = Field(..., min_length=1, max_length=100)
    fcm_token: Optional[str] = None


class AuthResponse(BaseModel):
    user: "UserResponse"
    is_new_user: bool
    token: Optional[str] = None


# ── Smart Fare Intelligence ───────────────────────────────────────────────────

class FareIntelligenceRequest(BaseModel):
    pickup_lat: float
    pickup_lng: float
    pickup_address: str
    dropoff_lat: float
    dropoff_lng: float
    dropoff_address: str
    city: Optional[str] = "Pune"
    vehicle_category: Optional[str] = None  # None for all, or 'bike', 'auto', 'cab'


class ProviderFareQuote(BaseModel):
    provider_id: str  # "uber", "ola", "rapido"
    provider_name: str  # "Uber", "Ola", "Rapido"
    vehicle_category: str  # "bike", "auto", "cab"
    tier_name: str  # "Uber Go", "Ola Prime", "Rapido Bike", etc.
    fare_min: float
    fare_max: float
    fare_display: str  # "₹180 - ₹210" or "₹95"
    currency: str = "INR"
    eta_minutes: int
    is_verified_quote: bool  # True only if returned by official partner API
    data_source: str  # "verified_partner_api" or "indicative_city_rate_card"
    quote_timestamp: datetime
    disclaimer: str
    deep_link_url: Optional[str] = None


class MyWhiteShipSharedEstimate(BaseModel):
    shared_fare_per_person: float
    solo_market_benchmark: float
    potential_savings_inr: float
    potential_savings_pct: float
    available_pool_seats: int


class ProviderStatusInfo(BaseModel):
    provider_id: str
    provider_name: str
    is_available: bool
    status_reason: str
    auth_mode: str


class FareIntelligenceResponse(BaseModel):
    route_distance_km: float
    route_duration_minutes: int
    pickup_address: str
    dropoff_address: str
    city: str
    quotes: list[ProviderFareQuote]
    white_ship_shared: MyWhiteShipSharedEstimate
    provider_statuses: list[ProviderStatusInfo]
    retrieval_timestamp: datetime
    legal_disclaimer: str


# avoid circular — import at bottom
from app.schemas.user import UserResponse  # noqa: E402
AuthResponse.model_rebuild()
