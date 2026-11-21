"""RideGroup and RideMember ORM models."""

from __future__ import annotations

import enum
import uuid
from datetime import datetime
from typing import Optional

from sqlalchemy import DateTime, Enum, ForeignKey, Integer, String, func
from sqlalchemy.dialects.postgresql import UUID
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.core.database import Base


class GroupStatusEnum(str, enum.Enum):
    forming = "forming"
    confirmed = "confirmed"
    active = "active"
    completed = "completed"
    cancelled = "cancelled"


class MemberRoleEnum(str, enum.Enum):
    creator = "creator"
    member = "member"


class MemberStatusEnum(str, enum.Enum):
    pending = "pending"
    accepted = "accepted"
    declined = "declined"
    left = "left"


class RideGroup(Base):
    """A confirmed ride-share group."""

    __tablename__ = "ride_groups"

    id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True), primary_key=True, default=uuid.uuid4
    )
    name: Mapped[str | None] = mapped_column(String(100), nullable=True)
    match_id: Mapped[uuid.UUID | None] = mapped_column(
        UUID(as_uuid=True), ForeignKey("ride_matches.id", ondelete="SET NULL"), nullable=True
    )
    status: Mapped[GroupStatusEnum] = mapped_column(
        Enum(GroupStatusEnum), default=GroupStatusEnum.forming, nullable=False, index=True
    )
    max_members: Mapped[int] = mapped_column(Integer, default=4, nullable=False)
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=func.now(), nullable=False
    )
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=func.now(), onupdate=func.now(), nullable=False
    )

    members: Mapped[list["RideMember"]] = relationship(
        "RideMember", back_populates="group", cascade="all, delete-orphan"
    )


class RideMember(Base):
    """Membership of a user in a RideGroup."""

    __tablename__ = "ride_members"

    id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True), primary_key=True, default=uuid.uuid4
    )
    group_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True), ForeignKey("ride_groups.id", ondelete="CASCADE"), nullable=False, index=True
    )
    user_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True), ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True
    )
    journey_id: Mapped[uuid.UUID | None] = mapped_column(
        UUID(as_uuid=True), ForeignKey("journeys.id", ondelete="SET NULL"), nullable=True
    )
    role: Mapped[MemberRoleEnum] = mapped_column(
        Enum(MemberRoleEnum), default=MemberRoleEnum.member, nullable=False
    )
    status: Mapped[MemberStatusEnum] = mapped_column(
        Enum(MemberStatusEnum), default=MemberStatusEnum.pending, nullable=False, index=True
    )
    joined_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=func.now(), nullable=False
    )

    group: Mapped["RideGroup"] = relationship("RideGroup", back_populates="members")
    user: Mapped["app.models.user.User"] = relationship("User")  # type: ignore[name-defined]
    journey: Mapped[Optional["app.models.journey.Journey"]] = relationship("Journey")  # type: ignore[name-defined]
