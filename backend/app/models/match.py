"""RideMatch ORM model."""

from __future__ import annotations

import enum
import uuid
from datetime import datetime

from sqlalchemy import DateTime, Enum, Float, ForeignKey, func
from sqlalchemy.dialects.postgresql import UUID
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.core.database import Base


class MatchStatusEnum(str, enum.Enum):
    pending = "pending"
    accepted = "accepted"
    declined = "declined"
    expired = "expired"


class RideMatch(Base):
    """Computed match between two journeys."""

    __tablename__ = "ride_matches"

    id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True), primary_key=True, default=uuid.uuid4
    )
    journey_a_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True),
        ForeignKey("journeys.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )
    journey_b_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True),
        ForeignKey("journeys.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )

    # ── 5 score components ────────────────────────────────────────────────────
    score_pickup: Mapped[float] = mapped_column(Float, nullable=False)
    score_destination: Mapped[float] = mapped_column(Float, nullable=False)
    score_route: Mapped[float] = mapped_column(Float, nullable=False)
    score_time: Mapped[float] = mapped_column(Float, nullable=False)
    score_savings: Mapped[float] = mapped_column(Float, nullable=False)
    match_score: Mapped[float] = mapped_column(Float, nullable=False, index=True)

    # ── Derived metrics ───────────────────────────────────────────────────────
    pickup_distance_km: Mapped[float] = mapped_column(Float, nullable=False)
    destination_distance_km: Mapped[float] = mapped_column(Float, nullable=False)
    shared_distance_km: Mapped[float | None] = mapped_column(Float, nullable=True)
    time_gap_minutes: Mapped[float] = mapped_column(Float, nullable=False)
    estimated_detour_minutes: Mapped[float | None] = mapped_column(Float, nullable=True)
    shared_fare_per_person_inr: Mapped[float | None] = mapped_column(Float, nullable=True)

    status: Mapped[MatchStatusEnum] = mapped_column(
        Enum(MatchStatusEnum), default=MatchStatusEnum.pending, nullable=False, index=True
    )
    expires_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=func.now(), nullable=False
    )

    journey_a: Mapped["app.models.journey.Journey"] = relationship(  # type: ignore[name-defined]
        "Journey", foreign_keys=[journey_a_id], back_populates="matches_as_a"
    )
    journey_b: Mapped["app.models.journey.Journey"] = relationship(  # type: ignore[name-defined]
        "Journey", foreign_keys=[journey_b_id], back_populates="matches_as_b"
    )
