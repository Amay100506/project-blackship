"""Rating, Report, Block ORM models."""

from __future__ import annotations

import enum
import uuid
from datetime import datetime

from sqlalchemy import Boolean, CheckConstraint, DateTime, Enum, Float, ForeignKey, Integer, String, Text, func
from sqlalchemy.dialects.postgresql import UUID
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.core.database import Base


class ReportReasonEnum(str, enum.Enum):
    no_show = "no_show"
    unsafe_behaviour = "unsafe_behaviour"
    harassment = "harassment"
    inappropriate_content = "inappropriate_content"
    fraud = "fraud"
    other = "other"


class Rating(Base):
    """Post-ride rating given by one user to another."""

    __tablename__ = "ratings"

    id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True), primary_key=True, default=uuid.uuid4
    )
    group_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True), ForeignKey("ride_groups.id", ondelete="CASCADE"), nullable=False, index=True
    )
    rater_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True), ForeignKey("users.id", ondelete="CASCADE"), nullable=False
    )
    ratee_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True), ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True
    )
    score: Mapped[int] = mapped_column(
        Integer,
        CheckConstraint("score >= 1 AND score <= 5", name="rating_score_range"),
        nullable=False,
    )
    comment: Mapped[str | None] = mapped_column(Text, nullable=True)
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=func.now(), nullable=False
    )

    rater: Mapped["app.models.user.User"] = relationship("User", foreign_keys=[rater_id])  # type: ignore[name-defined]
    ratee: Mapped["app.models.user.User"] = relationship("User", foreign_keys=[ratee_id])  # type: ignore[name-defined]


class Report(Base):
    """User safety report."""

    __tablename__ = "reports"

    id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True), primary_key=True, default=uuid.uuid4
    )
    reporter_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True), ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True
    )
    reported_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True), ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True
    )
    group_id: Mapped[uuid.UUID | None] = mapped_column(
        UUID(as_uuid=True), ForeignKey("ride_groups.id", ondelete="SET NULL"), nullable=True
    )
    reason: Mapped[ReportReasonEnum] = mapped_column(Enum(ReportReasonEnum), nullable=False)
    description: Mapped[str | None] = mapped_column(Text, nullable=True)
    is_resolved: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=func.now(), nullable=False
    )

    reporter: Mapped["app.models.user.User"] = relationship("User", foreign_keys=[reporter_id])  # type: ignore[name-defined]
    reported: Mapped["app.models.user.User"] = relationship("User", foreign_keys=[reported_id])  # type: ignore[name-defined]


class Block(Base):
    """User-to-user block to prevent matching."""

    __tablename__ = "blocks"

    id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True), primary_key=True, default=uuid.uuid4
    )
    blocker_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True), ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True
    )
    blocked_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True), ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True
    )
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=func.now(), nullable=False
    )

    blocker: Mapped["app.models.user.User"] = relationship("User", foreign_keys=[blocker_id])  # type: ignore[name-defined]
    blocked: Mapped["app.models.user.User"] = relationship("User", foreign_keys=[blocked_id])  # type: ignore[name-defined]
