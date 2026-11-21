"""Community and CommunityMember ORM models."""

from __future__ import annotations

import enum
import uuid
from datetime import datetime

from sqlalchemy import Boolean, DateTime, Enum, ForeignKey, Integer, String, Text, func
from sqlalchemy.dialects.postgresql import UUID
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.core.database import Base


class CommunityTypeEnum(str, enum.Enum):
    residential = "residential"
    corporate = "corporate"
    educational = "educational"
    other = "other"


class CommunityMemberRoleEnum(str, enum.Enum):
    admin = "admin"
    moderator = "moderator"
    member = "member"


class Community(Base):
    """A geo-community (society, office park, college) for localised matching."""

    __tablename__ = "communities"

    id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True), primary_key=True, default=uuid.uuid4
    )
    name: Mapped[str] = mapped_column(String(200), nullable=False)
    description: Mapped[str | None] = mapped_column(Text, nullable=True)
    community_type: Mapped[CommunityTypeEnum] = mapped_column(
        Enum(CommunityTypeEnum), nullable=False
    )
    invite_code: Mapped[str | None] = mapped_column(String(20), unique=True, nullable=True, index=True)
    is_public: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)
    member_count: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=func.now(), nullable=False
    )

    members: Mapped[list["CommunityMember"]] = relationship(
        "CommunityMember", back_populates="community", cascade="all, delete-orphan"
    )


class CommunityMember(Base):
    """Membership of a user in a Community."""

    __tablename__ = "community_members"

    id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True), primary_key=True, default=uuid.uuid4
    )
    community_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True), ForeignKey("communities.id", ondelete="CASCADE"), nullable=False, index=True
    )
    user_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True), ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True
    )
    role: Mapped[CommunityMemberRoleEnum] = mapped_column(
        Enum(CommunityMemberRoleEnum), default=CommunityMemberRoleEnum.member, nullable=False
    )
    joined_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=func.now(), nullable=False
    )

    community: Mapped["Community"] = relationship("Community", back_populates="members")
    user: Mapped["app.models.user.User"] = relationship("User")  # type: ignore[name-defined]
