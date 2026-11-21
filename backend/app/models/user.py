"""ORM models: User, Verification, TrustedContact, ScheduledCommute."""

from __future__ import annotations

import enum
import uuid
from datetime import datetime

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


class GenderEnum(str, enum.Enum):
    male = "male"
    female = "female"
    other = "other"
    prefer_not_to_say = "prefer_not_to_say"


class VehicleCategoryEnum(str, enum.Enum):
    auto = "auto"
    bike = "bike"
    scooter = "scooter"
    car = "car"
    cab = "cab"
    mini = "mini"
    sedan = "sedan"
    suv = "suv"


class User(Base):
    """Platform user — authenticated via Firebase, profile stored here."""

    __tablename__ = "users"

    id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True), primary_key=True, default=uuid.uuid4
    )
    firebase_uid: Mapped[str] = mapped_column(String(128), unique=True, nullable=False, index=True)
    phone: Mapped[str] = mapped_column(String(15), unique=True, nullable=False, index=True)
    name: Mapped[str] = mapped_column(String(100), nullable=False)
    email: Mapped[str | None] = mapped_column(String(255), nullable=True)
    gender: Mapped[GenderEnum | None] = mapped_column(Enum(GenderEnum), nullable=True)
    profile_photo_url: Mapped[str | None] = mapped_column(String(500), nullable=True)
    home_address: Mapped[str | None] = mapped_column(Text, nullable=True)
    work_address: Mapped[str | None] = mapped_column(Text, nullable=True)
    preferred_vehicle: Mapped[VehicleCategoryEnum | None] = mapped_column(
        Enum(VehicleCategoryEnum), nullable=True
    )
    avg_rating: Mapped[float] = mapped_column(Float, default=5.0, nullable=False)
    total_rides: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
    total_savings_inr: Mapped[float] = mapped_column(Float, default=0.0, nullable=False)
    is_active: Mapped[bool] = mapped_column(Boolean, default=True, nullable=False)
    is_verified: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)
    fcm_token: Mapped[str | None] = mapped_column(String(500), nullable=True)
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=func.now(), nullable=False
    )
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=func.now(), onupdate=func.now(), nullable=False
    )

    # relationships
    verifications: Mapped[list["Verification"]] = relationship(
        "Verification", back_populates="user", cascade="all, delete-orphan"
    )
    trusted_contacts: Mapped[list["TrustedContact"]] = relationship(
        "TrustedContact", back_populates="user", cascade="all, delete-orphan"
    )
    scheduled_commutes: Mapped[list["ScheduledCommute"]] = relationship(
        "ScheduledCommute", back_populates="user", cascade="all, delete-orphan"
    )


class VerificationTypeEnum(str, enum.Enum):
    phone = "phone"
    email = "email"
    government_id = "government_id"


class Verification(Base):
    """Tracks OTP / ID verification attempts."""

    __tablename__ = "verifications"

    id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True), primary_key=True, default=uuid.uuid4
    )
    user_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True), ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True
    )
    verification_type: Mapped[VerificationTypeEnum] = mapped_column(
        Enum(VerificationTypeEnum), nullable=False
    )
    otp_hash: Mapped[str | None] = mapped_column(String(256), nullable=True)
    is_verified: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)
    expires_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=func.now(), nullable=False
    )

    user: Mapped["User"] = relationship("User", back_populates="verifications")


class TrustedContact(Base):
    """Emergency / trusted contacts for a user."""

    __tablename__ = "trusted_contacts"

    id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True), primary_key=True, default=uuid.uuid4
    )
    user_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True), ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True
    )
    name: Mapped[str] = mapped_column(String(100), nullable=False)
    phone: Mapped[str] = mapped_column(String(15), nullable=False)
    relation: Mapped[str | None] = mapped_column("relationship", String(50), nullable=True)
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=func.now(), nullable=False
    )

    user: Mapped["User"] = relationship("User", back_populates="trusted_contacts")


class DayOfWeekEnum(str, enum.Enum):
    monday = "monday"
    tuesday = "tuesday"
    wednesday = "wednesday"
    thursday = "thursday"
    friday = "friday"
    saturday = "saturday"
    sunday = "sunday"


class ScheduledCommute(Base):
    """Recurring commute schedule for a user."""

    __tablename__ = "scheduled_commutes"

    id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True), primary_key=True, default=uuid.uuid4
    )
    user_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True), ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True
    )
    pickup_lat: Mapped[float] = mapped_column(Float, nullable=False)
    pickup_lng: Mapped[float] = mapped_column(Float, nullable=False)
    pickup_address: Mapped[str | None] = mapped_column(Text, nullable=True)
    destination_lat: Mapped[float] = mapped_column(Float, nullable=False)
    destination_lng: Mapped[float] = mapped_column(Float, nullable=False)
    destination_address: Mapped[str | None] = mapped_column(Text, nullable=True)
    vehicle_category: Mapped[VehicleCategoryEnum] = mapped_column(
        Enum(VehicleCategoryEnum), nullable=False
    )
    departure_time: Mapped[str] = mapped_column(String(5), nullable=False)  # "HH:MM"
    days_of_week: Mapped[str] = mapped_column(String(100), nullable=False)  # JSON list
    is_active: Mapped[bool] = mapped_column(Boolean, default=True, nullable=False)
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=func.now(), nullable=False
    )

    user: Mapped["User"] = relationship("User", back_populates="scheduled_commutes")
