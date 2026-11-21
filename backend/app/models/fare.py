"""FareEstimate and FareSettlement ORM models."""

from __future__ import annotations

import enum
import uuid
from datetime import datetime

from sqlalchemy import DateTime, Enum, Float, ForeignKey, Integer, String, func
from sqlalchemy.dialects.postgresql import UUID
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.core.database import Base


class SettlementStatusEnum(str, enum.Enum):
    pending = "pending"
    settled = "settled"
    disputed = "disputed"


class FareEstimate(Base):
    """Pre-ride fare estimate for a group."""

    __tablename__ = "fare_estimates"

    id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True), primary_key=True, default=uuid.uuid4
    )
    group_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True), ForeignKey("ride_groups.id", ondelete="CASCADE"), nullable=False, index=True
    )
    total_distance_km: Mapped[float] = mapped_column(Float, nullable=False)
    solo_fare_inr: Mapped[float] = mapped_column(Float, nullable=False)
    shared_fare_per_person_inr: Mapped[float] = mapped_column(Float, nullable=False)
    num_members: Mapped[int] = mapped_column(Integer, nullable=False)
    savings_per_person_inr: Mapped[float] = mapped_column(Float, nullable=False)
    savings_pct: Mapped[float] = mapped_column(Float, nullable=False)
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=func.now(), nullable=False
    )

    group: Mapped["app.models.group.RideGroup"] = relationship("RideGroup")  # type: ignore[name-defined]


class FareSettlement(Base):
    """Post-ride fare settlement record per member."""

    __tablename__ = "fare_settlements"

    id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True), primary_key=True, default=uuid.uuid4
    )
    group_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True), ForeignKey("ride_groups.id", ondelete="CASCADE"), nullable=False, index=True
    )
    user_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True), ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True
    )
    amount_inr: Mapped[float] = mapped_column(Float, nullable=False)
    actual_distance_km: Mapped[float | None] = mapped_column(Float, nullable=True)
    payment_method: Mapped[str | None] = mapped_column(String(50), nullable=True)
    status: Mapped[SettlementStatusEnum] = mapped_column(
        Enum(SettlementStatusEnum), default=SettlementStatusEnum.pending, nullable=False
    )
    settled_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=func.now(), nullable=False
    )

    user: Mapped["app.models.user.User"] = relationship("User")  # type: ignore[name-defined]
