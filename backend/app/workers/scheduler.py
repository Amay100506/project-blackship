"""Open-source background scheduler for periodic ride lifecycle tasks:

1. Expired Journey Archival: Transitions stale pending journeys past departure time.
2. Recurring Commute Generation: Automatically generates scheduled rides from user commutes.
3. System Gauges: Periodically refreshes Prometheus metrics (active journeys, etc.).
"""

from __future__ import annotations

import asyncio
import json
import logging
import uuid
from datetime import datetime, timedelta, timezone

from sqlalchemy import and_, func, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.database import AsyncSessionLocal
from app.core.metrics import metrics
from app.core.redis_client import redis_client
from app.models.journey import Journey, JourneyStatusEnum
from app.models.user import ScheduledCommute
from app.utils.maps import get_route_geometry

logger = logging.getLogger("worker.scheduler")


async def cleanup_expired_journeys(db: AsyncSession) -> int:
    """Find pending journeys whose departure time has passed by more than 30 minutes, and cancel them."""
    cutoff = datetime.now(timezone.utc) - timedelta(minutes=30)
    query = select(Journey).where(
        and_(
            Journey.status == JourneyStatusEnum.pending,
            Journey.departure_time < cutoff,
        )
    )
    result = await db.execute(query)
    stale_journeys = result.scalars().all()

    for j in stale_journeys:
        j.status = JourneyStatusEnum.cancelled
    if stale_journeys:
        await db.commit()
        logger.info("Scheduler archived %d expired journeys", len(stale_journeys))
    return len(stale_journeys)


async def generate_daily_scheduled_commutes(db: AsyncSession) -> int:
    """Check recurring ScheduledCommute rules and generate journeys for today if not already created."""
    now = datetime.now(timezone.utc)
    day_name = now.strftime("%A").lower()  # e.g. "monday", "tuesday"

    # Fetch active scheduled commutes
    query = select(ScheduledCommute).where(ScheduledCommute.is_active == True)  # noqa: E712
    result = await db.execute(query)
    commutes = result.scalars().all()

    generated_count = 0
    today_start = now.replace(hour=0, minute=0, second=0, microsecond=0)
    today_end = today_start + timedelta(days=1)

    for sc in commutes:
        try:
            days = json.loads(sc.days_of_week) if sc.days_of_week.startswith("[") else [d.strip().lower() for d in sc.days_of_week.split(",")]
        except Exception:
            days = [sc.days_of_week.lower()]

        if day_name not in days:
            continue

        # Check if journey already generated for this user and route today
        existing_q = select(Journey).where(
            and_(
                Journey.user_id == sc.user_id,
                Journey.created_at >= today_start,
                Journey.created_at < today_end,
                Journey.pickup_lat == sc.pickup_lat,
                Journey.pickup_lng == sc.pickup_lng,
            )
        )
        existing = (await db.execute(existing_q)).scalar_one_or_none()
        if existing:
            continue

        # Parse departure time "HH:MM"
        try:
            hour_str, min_str = sc.departure_time.split(":")
            departure_dt = now.replace(hour=int(hour_str), minute=int(min_str), second=0, microsecond=0)
            if departure_dt < now:
                # If departure passed today, schedule for next occurrence or skip
                continue
        except Exception:
            continue

        # Calculate routing geometry
        geom = await get_route_geometry((sc.pickup_lat, sc.pickup_lng), (sc.destination_lat, sc.destination_lng))

        new_journey = Journey(
            user_id=sc.user_id,
            pickup_address=sc.pickup_address,
            pickup_lat=sc.pickup_lat,
            pickup_lng=sc.pickup_lng,
            pickup_point=f"POINT({sc.pickup_lng} {sc.pickup_lat})",
            destination_address=sc.destination_address,
            destination_lat=sc.destination_lat,
            destination_lng=sc.destination_lng,
            destination_point=f"POINT({sc.destination_lng} {sc.destination_lat})",
            route_geometry=geom["linestring_wkt"],
            route_distance_km=geom["distance_km"],
            route_duration_min=geom["duration_min"],
            departure_time=departure_dt,
            flexible_minutes=15,
            vehicle_category=sc.vehicle_category,
            seats_available=1,
            status=JourneyStatusEnum.pending,
            notes="Automated recurring commute journey",
        )
        db.add(new_journey)
        await db.commit()
        await db.refresh(new_journey)

        # Queue matching job for the new journey
        try:
            payload = json.dumps({"journey_id": str(new_journey.id), "user_id": str(sc.user_id)})
            await redis_client.lpush("queue:matching", payload)
        except Exception:
            pass

        generated_count += 1

    if generated_count:
        logger.info("Scheduler generated %d automated journeys from scheduled commutes", generated_count)
    return generated_count


async def refresh_platform_metrics(db: AsyncSession) -> None:
    """Update in-memory Prometheus gauges."""
    active_count_q = select(func.count()).select_from(Journey).where(Journey.status == JourneyStatusEnum.pending)
    res = await db.execute(active_count_q)
    active_count = res.scalar() or 0
    metrics.set_gauge("blackship_active_journeys_count", float(active_count))


async def run_scheduler_cycle():
    """Execute a single scheduler maintenance sweep."""
    async with AsyncSessionLocal() as db:
        await cleanup_expired_journeys(db)
        await generate_daily_scheduled_commutes(db)
        await refresh_platform_metrics(db)


async def run_scheduler_daemon(interval_seconds: int = 60):
    """Run recurring scheduler loop."""
    logger.info("Scheduler worker daemon started (interval=%ds)...", interval_seconds)
    while True:
        try:
            await run_scheduler_cycle()
        except asyncio.CancelledError:
            logger.info("Scheduler shutting down...")
            break
        except Exception as exc:
            logger.error("Error during scheduler cycle: %s", exc, exc_info=True)
        await asyncio.sleep(interval_seconds)


if __name__ == "__main__":
    logging.basicConfig(level=logging.INFO)
    asyncio.run(run_scheduler_daemon())
