"""Journey creation, search, discovery, and cancellation router."""

from __future__ import annotations

import logging
import uuid
from typing import List, Optional

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy.ext.asyncio import AsyncSession

from app.api.v1.routers.users import get_current_db_user
from app.core.database import get_db
from app.models.journey import Journey, JourneyStatusEnum
from app.models.user import User
from app.schemas.journey import JourneyCreate, JourneyResponse, JourneyUpdate, RadarJourneyItem
from app.services.journey_service import (
    cancel_journey,
    create_journey,
    get_journey_by_id,
    list_journeys_for_user,
    list_radar_journeys,
    update_journey,
)
from app.services.matching_service import MatchingService

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/journeys", tags=["journeys"])


@router.get("/radar", response_model=List[RadarJourneyItem])
async def explore_ride_radar(
    lat: float = Query(18.5987, ge=-90, le=90, description="Center latitude (e.g. Wakad)"),
    lng: float = Query(73.7634, ge=-180, le=180, description="Center longitude (e.g. Wakad)"),
    radius_km: float = Query(10.0, ge=0.5, le=50.0, description="Search radius in km"),
    vehicle_category: Optional[str] = Query(None, description="Optional vehicle category filter"),
    time_window_minutes: int = Query(60, ge=5, le=240, description="Max minutes until departure"),
    women_only: Optional[bool] = Query(None, description="Filter exclusively for Women-Only safe commutes"),
    user: User = Depends(get_current_db_user),
    db: AsyncSession = Depends(get_db),
):
    """Ride Radar: Discover nearby published journeys with privacy-preserving approximate locations."""
    u_gender = getattr(user.gender, "value", str(user.gender)) if user.gender else None
    return await list_radar_journeys(
        db=db,
        lat=lat,
        lng=lng,
        radius_km=radius_km,
        vehicle_category=vehicle_category,
        time_window_minutes=time_window_minutes,
        exclude_user_id=user.id,
        women_only=women_only,
        current_user_gender=u_gender,
    )


@router.post("", response_model=JourneyResponse, status_code=status.HTTP_201_CREATED)
async def publish_journey(
    payload: JourneyCreate,
    user: User = Depends(get_current_db_user),
    db: AsyncSession = Depends(get_db),
):
    """Publish a planned commuter journey and trigger the matching engine."""
    journey = await create_journey(db=db, user=user, data=payload)
    await db.commit()
    await db.refresh(journey)

    # Trigger async matching evaluation
    try:
        await MatchingService.find_matches_for_journey(db, journey.id, persist=True)
    except Exception as exc:
        logger.warning("Matching engine execution error: %s", exc)

    return journey


@router.get("", response_model=List[JourneyResponse])
async def list_my_journeys(
    status: Optional[JourneyStatusEnum] = Query(None, description="Filter by journey status"),
    limit: int = Query(20, ge=1, le=100),
    offset: int = Query(0, ge=0),
    user: User = Depends(get_current_db_user),
    db: AsyncSession = Depends(get_db),
):
    """List published journeys for the authenticated user."""
    return await list_journeys_for_user(db=db, user_id=user.id, status=status, limit=limit, offset=offset)


@router.get("/{journey_id}", response_model=JourneyResponse)
async def get_journey_detail(
    journey_id: uuid.UUID,
    user: User = Depends(get_current_db_user),
    db: AsyncSession = Depends(get_db),
):
    """Get details of a specific journey."""
    journey = await get_journey_by_id(db=db, journey_id=journey_id)
    if not journey:
        raise HTTPException(status_code=404, detail="Journey not found")
    return journey


@router.patch("/{journey_id}", response_model=JourneyResponse)
async def modify_journey(
    journey_id: uuid.UUID,
    payload: JourneyUpdate,
    user: User = Depends(get_current_db_user),
    db: AsyncSession = Depends(get_db),
):
    """Modify departure time or flexibility of a pending journey."""
    journey = await get_journey_by_id(db=db, journey_id=journey_id)
    if not journey:
        raise HTTPException(status_code=404, detail="Journey not found")
    if journey.user_id != user.id:
        raise HTTPException(status_code=403, detail="Not authorized to edit this journey")
    if journey.status != JourneyStatusEnum.pending:
        raise HTTPException(status_code=400, detail="Only pending journeys can be modified")

    updated = await update_journey(db=db, journey=journey, data=payload)
    await db.commit()
    await db.refresh(updated)
    return updated


@router.delete("/{journey_id}", response_model=JourneyResponse)
async def cancel_commuter_journey(
    journey_id: uuid.UUID,
    user: User = Depends(get_current_db_user),
    db: AsyncSession = Depends(get_db),
):
    """Cancel a journey."""
    journey = await get_journey_by_id(db=db, journey_id=journey_id)
    if not journey:
        raise HTTPException(status_code=404, detail="Journey not found")
    if journey.user_id != user.id:
        raise HTTPException(status_code=403, detail="Not authorized to cancel this journey")

    cancelled = await cancel_journey(db=db, journey=journey)
    await db.commit()
    await db.refresh(cancelled)
    return cancelled
