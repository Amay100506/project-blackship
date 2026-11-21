"""Journey ORM model with PostGIS geography columns."""

from __future__ import annotations

import enum
import uuid
from datetime import datetime

from geoalchemy2 import Geography
from sqlalchemy import (
    Boolean,
    DateTime,
    Enum,
    Float,
    ForeignKey,
    Integer,
    String,
    Text,
    func,
)
from sqlalchemy.dialects.postgresql import UUID
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.core.database import Base
from app.models.spatial_types import LineStringGeography, PointGeography
from app.models.user import VehicleCategoryEnum


class JourneyStatusEnum(str, enum.Enum):
    pending = "pending"
    matched = "matched"
    active = "active"
    completed = "completed"
    cancelled = "cancelled"


class Journey(Base):
    """A single journey posted by a user looking for a ride-share."""

    __tablename__ = "journeys"

    id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True), primary_key=True, default=uuid.uuid4
    )
    user_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True), ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True
    )

    # ── Location ──────────────────────────────────────────────────────────────
    pickup_address: Mapped[str | None] = mapped_column(Text, nullable=True)
    pickup_lat: Mapped[float] = mapped_column(Float, nullable=False)
    pickup_lng: Mapped[float] = mapped_column(Float, nullable=False)
    pickup_point: Mapped[str] = mapped_column(
        PointGeography(srid=4326), nullable=False
    )

    destination_address: Mapped[str | None] = mapped_column(Text, nullable=True)
    destination_lat: Mapped[float] = mapped_column(Float, nullable=False)
    destination_lng: Mapped[float] = mapped_column(Float, nullable=False)
    destination_point: Mapped[str] = mapped_column(
        PointGeography(srid=4326), nullable=False
    )

    # Encoded polyline / LINESTRING from Google Maps
    route_geometry: Mapped[str | None] = mapped_column(
        LineStringGeography(srid=4326), nullable=True
    )
    route_distance_km: Mapped[float | None] = mapped_column(Float, nullable=True)
    route_duration_min: Mapped[float | None] = mapped_column(Float, nullable=True)

    # ── Ride preferences ──────────────────────────────────────────────────────
    vehicle_category: Mapped[VehicleCategoryEnum] = mapped_column(
        Enum(VehicleCategoryEnum), nullable=False
    )
    seats_available: Mapped[int] = mapped_column(Integer, default=1, nullable=False)
    departure_time: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False, index=True)
    flexible_minutes: Mapped[int] = mapped_column(Integer, default=10, nullable=False)
    is_women_only: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False, index=True)

    # ── Status / meta ─────────────────────────────────────────────────────────
    status: Mapped[JourneyStatusEnum] = mapped_column(
        Enum(JourneyStatusEnum), default=JourneyStatusEnum.pending, nullable=False, index=True
    )
    notes: Mapped[str | None] = mapped_column(Text, nullable=True)
    solo_fare_estimate_inr: Mapped[float | None] = mapped_column(Float, nullable=True)

    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=func.now(), nullable=False
    )
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=func.now(), onupdate=func.now(), nullable=False
    )

    # ── Relationships ─────────────────────────────────────────────────────────
    user: Mapped["app.models.user.User"] = relationship("User")  # type: ignore[name-defined]
    matches_as_a: Mapped[list["app.models.match.RideMatch"]] = relationship(  # type: ignore[name-defined]
        "RideMatch", foreign_keys="RideMatch.journey_a_id", back_populates="journey_a"
    )
    matches_as_b: Mapped[list["app.models.match.RideMatch"]] = relationship(  # type: ignore[name-defined]
        "RideMatch", foreign_keys="RideMatch.journey_b_id", back_populates="journey_b"
    )
