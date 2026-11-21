"""Journey service: create, list, cancel journeys + route geometry via Google Maps."""

from __future__ import annotations

import logging
import uuid
from datetime import datetime, timedelta, timezone
from typing import List, Optional

from geoalchemy2.functions import ST_GeomFromText
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.config import get_settings
from app.models.journey import Journey, JourneyStatusEnum
from app.models.user import GenderEnum, User
from app.schemas.journey import JourneyCreate, JourneyUpdate
from app.utils.maps import get_route_geometry
from app.utils.geo import haversine
from fastapi import HTTPException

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

    if data.is_women_only:
        user_gender = getattr(user.gender, "value", str(user.gender)) if user.gender else None
        if user_gender != GenderEnum.female.value:
            raise HTTPException(
                status_code=400,
                detail="Women-only commute mode is strictly available for female commuters."
            )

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
        is_women_only=data.is_women_only,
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


async def list_radar_journeys(
    db: AsyncSession,
    lat: float,
    lng: float,
    radius_km: float = 10.0,
    vehicle_category: Optional[str] = None,
    time_window_minutes: int = 60,
    exclude_user_id: Optional[uuid.UUID] = None,
    women_only: Optional[bool] = None,
    current_user_gender: Optional[str] = None,
) -> List[dict]:
    """Retrieve nearby pending journeys with privacy-preserving approximate locations (Module 4: Ride Radar)."""
    import hashlib
    from sqlalchemy.orm import selectinload

    delta_lat = radius_km / 111.0
    delta_lng = radius_km / 105.0

    now = datetime.now(timezone.utc)
    max_dep = now + timedelta(minutes=time_window_minutes)

    stmt = (
        select(Journey)
        .options(selectinload(Journey.user))
        .where(
            Journey.status == JourneyStatusEnum.pending,
            Journey.seats_available >= 1,
            Journey.pickup_lat.between(lat - delta_lat, lat + delta_lat),
            Journey.pickup_lng.between(lng - delta_lng, lng + delta_lng),
        )
    )
    if exclude_user_id:
        stmt = stmt.where(Journey.user_id != exclude_user_id)
    if vehicle_category:
        stmt = stmt.where(Journey.vehicle_category == vehicle_category)
    if women_only is True:
        stmt = stmt.where(Journey.is_women_only == True)  # noqa: E712
    if current_user_gender and current_user_gender.lower() == "male":
        # Safety/privacy safeguard: male users cannot see or browse women-only journeys
        stmt = stmt.where(Journey.is_women_only == False)  # noqa: E712

    res = await db.execute(stmt)
    journeys = res.scalars().all()

    radar_items = []
    for j in journeys:
        # Check actual haversine distance
        dist = haversine(lat, lng, j.pickup_lat, j.pickup_lng)
        if dist > radius_km:
            continue

        # Deterministic coordinate fuzzing (~250-350m offset based on journey ID hash)
        seed = str(j.id)
        h = int(hashlib.md5(seed.encode()).hexdigest()[:6], 16)
        fuzz_lat = round(j.pickup_lat + (((h % 500) - 250) / 100000.0), 4)
        fuzz_lng = round(j.pickup_lng + ((((h >> 8) % 500) - 250) / 100000.0), 4)

        # Privacy alias for username
        u_name = j.user.name if j.user else "Commuter"
        parts = u_name.split()
        alias = f"{parts[0]} {parts[1][0]}." if len(parts) > 1 else parts[0]

        solo = j.solo_fare_estimate_inr or (settings.BASE_FARE_INR + (j.route_distance_km or 8.0) * settings.PER_KM_RATE_INR)
        shared = round((solo * 1.10) / 2.0, 2)
        savings = round(solo - shared, 2)

        radar_items.append({
            "id": j.id,
            "approximate_pickup_lat": fuzz_lat,
            "approximate_pickup_lng": fuzz_lng,
            "approximate_pickup_area": j.pickup_address.split(",")[0] if j.pickup_address else "Nearby corridor",
            "approximate_destination_area": j.destination_address.split(",")[0] if j.destination_address else "Destination area",
            "vehicle_category": j.vehicle_category,
            "seats_available": j.seats_available,
            "departure_time": j.departure_time,
            "flexible_minutes": j.flexible_minutes,
            "is_women_only": j.is_women_only,
            "estimated_shared_fare_inr": shared,
            "estimated_savings_inr": savings,
            "user_name_alias": alias,
            "user_rating": j.user.avg_rating if j.user else 5.0,
            "user_verified": j.user.is_verified if j.user else False,
            "distance_km": round(dist, 2),
        })

    radar_items.sort(key=lambda x: x["distance_km"])
    return radar_items
