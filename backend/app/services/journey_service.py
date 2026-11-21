"""Journey service: create, list, cancel journeys + route geometry via Google Maps."""

from __future__ import annotations

import logging
import uuid
from datetime import datetime, timezone
from typing import List, Optional

from geoalchemy2.functions import ST_GeomFromText
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.config import get_settings
from app.models.journey import Journey, JourneyStatusEnum
from app.models.user import User
from app.schemas.journey import JourneyCreate, JourneyUpdate
from app.utils.maps import get_route_geometry
from app.utils.geo import haversine

logger = logging.getLogger(__name__)
settings = get_settings()


def _make_point_wkt(lat: float, lng: float) -> str:
    return f"SRID=4326;POINT({lng} {lat})"


async def create_journey(
    db: AsyncSession,
    user: User,
    data: JourneyCreate,
) -> Journey:
    """Create a new journey, fetch route from Google Maps, estimate solo fare.

    Args:
        db: Async database session.
        user: Authenticated User ORM instance.
        data: Validated journey creation payload.

    Returns:
        Persisted Journey ORM instance.
    """
    # Fetch route geometry & distance from Google Maps
    route_wkt: Optional[str] = None
    route_distance_km: Optional[float] = None
    route_duration_min: Optional[float] = None

    try:
        route_info = await get_route_geometry(
            origin=(data.pickup_lat, data.pickup_lng),
            destination=(data.destination_lat, data.destination_lng),
        )
        if route_info:
            route_wkt = route_info.get("linestring_wkt")
            route_distance_km = route_info.get("distance_km")
            route_duration_min = route_info.get("duration_min")
    except Exception as exc:
        logger.warning("Google Maps route fetch failed: %s", exc)

    # Fallback haversine distance
    if route_distance_km is None:
        route_distance_km = haversine(
            data.pickup_lat, data.pickup_lng,
            data.destination_lat, data.destination_lng,
        )

    solo_fare = settings.BASE_FARE_INR + route_distance_km * settings.PER_KM_RATE_INR

    journey = Journey(
        user_id=user.id,
        pickup_lat=data.pickup_lat,
        pickup_lng=data.pickup_lng,
        pickup_address=data.pickup_address,
        pickup_point=_make_point_wkt(data.pickup_lat, data.pickup_lng),
        destination_lat=data.destination_lat,
        destination_lng=data.destination_lng,
        destination_address=data.destination_address,
        destination_point=_make_point_wkt(data.destination_lat, data.destination_lng),
        route_geometry=f"SRID=4326;{route_wkt}" if route_wkt else None,
        route_distance_km=route_distance_km,
        route_duration_min=route_duration_min,
        vehicle_category=data.vehicle_category,
        seats_available=data.seats_available,
        departure_time=data.departure_time,
        flexible_minutes=data.flexible_minutes,
        notes=data.notes,
        solo_fare_estimate_inr=solo_fare,
    )
    db.add(journey)
    await db.flush()
    logger.info("Journey %s created for user %s", journey.id, user.id)
    return journey


async def get_journey_by_id(db: AsyncSession, journey_id: uuid.UUID) -> Optional[Journey]:
    """Fetch a journey by primary key."""
    result = await db.execute(select(Journey).where(Journey.id == journey_id))
    return result.scalar_one_or_none()


async def list_journeys_for_user(
    db: AsyncSession,
    user_id: uuid.UUID,
    status: Optional[JourneyStatusEnum] = None,
    limit: int = 20,
    offset: int = 0,
) -> List[Journey]:
    """List journeys for a given user, optionally filtered by status."""
    stmt = select(Journey).where(Journey.user_id == user_id)
    if status:
        stmt = stmt.where(Journey.status == status)
    stmt = stmt.order_by(Journey.departure_time.desc()).limit(limit).offset(offset)
    result = await db.execute(stmt)
    return list(result.scalars().all())


async def update_journey(
    db: AsyncSession,
    journey: Journey,
    data: JourneyUpdate,
) -> Journey:
    """Partially update a journey."""
    update_data = data.model_dump(exclude_unset=True)
    for field, value in update_data.items():
        setattr(journey, field, value)
    await db.flush()
    return journey


async def cancel_journey(db: AsyncSession, journey: Journey) -> Journey:
    """Cancel a pending journey."""
    journey.status = JourneyStatusEnum.cancelled
    await db.flush()
    logger.info("Journey %s cancelled", journey.id)
    return journey
