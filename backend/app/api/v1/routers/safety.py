"""Safety, ratings, incident reports, blocking, and SOS endpoints."""

from __future__ import annotations

import json
import secrets
import uuid
from datetime import datetime, timezone
from typing import Any, Dict, Optional

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.api.v1.routers.users import get_current_db_user
from app.core.database import get_db
from app.core.rate_limit import RateLimiter
from app.core.redis_client import redis_client
from app.models.journey import Journey
from app.models.user import User
from app.schemas.schemas import (
    RatingCreate,
    RatingResponse,
    ReportCreate,
    ReportResponse,
    SOSRequest,
)
from app.services.safety_service import SafetyService

router = APIRouter(prefix="/safety", tags=["safety"])

# In-memory tracking session store as fallback
_LOCAL_TRACKING_STORE: Dict[str, Dict[str, Any]] = {}


@router.post("/ratings", response_model=RatingResponse, status_code=status.HTTP_201_CREATED)
async def submit_commuter_rating(
    payload: RatingCreate,
    user: User = Depends(get_current_db_user),
    db: AsyncSession = Depends(get_db),
):
    """Rate a co-passenger after completed journey."""
    return await SafetyService.submit_rating(
        db=db,
        rater_id=user.id,
        group_id=payload.group_id,
        ratee_id=payload.ratee_id,
        score=payload.score,
        comment=payload.comment,
    )


@router.post("/reports", response_model=ReportResponse, status_code=status.HTTP_201_CREATED)
async def submit_safety_report(
    payload: ReportCreate,
    user: User = Depends(get_current_db_user),
    db: AsyncSession = Depends(get_db),
):
    """Report unsafe behaviour, harassment, or no-show."""
    return await SafetyService.submit_report(
        db=db,
        reporter_id=user.id,
        reported_user_id=payload.reported_user_id,
        reason=payload.reason,
        description=payload.description,
        group_id=payload.group_id,
    )


@router.post("/blocks/{blocked_user_id}", status_code=status.HTTP_201_CREATED)
async def block_commuter(
    blocked_user_id: uuid.UUID,
    user: User = Depends(get_current_db_user),
    db: AsyncSession = Depends(get_db),
):
    """Block a commuter to prevent future matches."""
    await SafetyService.block_user(db=db, blocker_id=user.id, blocked_id=blocked_user_id)
    return {"status": "BLOCKED", "blocked_user_id": str(blocked_user_id)}


@router.delete("/blocks/{blocked_user_id}", status_code=status.HTTP_204_NO_CONTENT)
async def unblock_commuter(
    blocked_user_id: uuid.UUID,
    user: User = Depends(get_current_db_user),
    db: AsyncSession = Depends(get_db),
):
    """Unblock a commuter."""
    await SafetyService.unblock_user(db=db, blocker_id=user.id, blocked_id=blocked_user_id)
    return None


@router.post("/sos", dependencies=[Depends(RateLimiter(requests=10, window_seconds=60, key_prefix="sos"))])
async def trigger_emergency_sos(
    payload: SOSRequest,
    user: User = Depends(get_current_db_user),
    db: AsyncSession = Depends(get_db),
) -> Dict[str, Any]:
    """Trigger SOS emergency signal during an active journey."""
    return await SafetyService.trigger_sos(
        db=db,
        user_id=user.id,
        group_id=payload.group_id or uuid.uuid4(),
        lat=payload.lat or 18.5204,
        lng=payload.lng or 73.8567,
    )


@router.post("/share-trip/{journey_id}")
async def create_shareable_live_trip_link(
    journey_id: uuid.UUID,
    user: User = Depends(get_current_db_user),
    db: AsyncSession = Depends(get_db),
) -> Dict[str, Any]:
    """Generate a secure, open web link for friends and family to track this trip live without an account."""
    res = await db.execute(select(Journey).where(Journey.id == journey_id))
    journey = res.scalar_one_or_none()
    if not journey:
        raise HTTPException(status_code=404, detail="Journey not found")
    if journey.user_id != user.id:
        raise HTTPException(status_code=403, detail="Only the journey owner can generate a tracking link")

    token = secrets.token_urlsafe(12)
    track_data = {
        "token": token,
        "journey_id": str(journey.id),
        "commuter_name": user.name.split()[0] if user.name else "Commuter",
        "commuter_verified": user.is_verified,
        "phone_masked": user.phone[:3] + "••••" + user.phone[-3:] if len(user.phone) >= 7 else "••••••",
        "vehicle_category": getattr(journey.vehicle_category, "value", str(journey.vehicle_category)),
        "pickup_address": journey.pickup_address or "Pickup Location",
        "pickup_lat": journey.pickup_lat,
        "pickup_lng": journey.pickup_lng,
        "destination_address": journey.destination_address or "Destination Location",
        "destination_lat": journey.destination_lat,
        "destination_lng": journey.destination_lng,
        "current_lat": journey.pickup_lat,
        "current_lng": journey.pickup_lng,
        "status": getattr(journey.status, "value", str(journey.status)),
        "is_women_only": journey.is_women_only,
        "distance_km": journey.route_distance_km or 8.0,
        "duration_min": journey.route_duration_min or 25.0,
        "departure_time": journey.departure_time.isoformat(),
        "created_at": datetime.now(timezone.utc).isoformat(),
    }

    _LOCAL_TRACKING_STORE[token] = track_data
    try:
        await redis_client.set(f"trip_track:{token}", json.dumps(track_data), ex=21600)  # 6 hours
    except Exception:
        pass

    return {
        "status": "success",
        "tracking_token": token,
        "tracking_url": f"/track/{token}",
        "expires_in_hours": 6,
        "message": "Live trip sharing activated. Anyone with this link can track your route and location.",
    }


@router.get("/track/{token}/live")
async def get_live_tracking_data(token: str) -> Dict[str, Any]:
    """Public unauthenticated endpoint returning real-time coordinates and route for a shared trip link."""
    # Check local store first
    data = _LOCAL_TRACKING_STORE.get(token)
    if not data:
        try:
            cached = await redis_client.get(f"trip_track:{token}")
            if cached:
                data = json.loads(cached)
                _LOCAL_TRACKING_STORE[token] = data
        except Exception:
            pass

    if not data:
        raise HTTPException(status_code=404, detail="Shared trip tracking link expired or invalid.")

    return data


@router.post("/track/{token}/location")
async def update_live_tracking_location(
    token: str,
    lat: float = Query(..., ge=-90, le=90),
    lng: float = Query(..., ge=-180, le=180),
) -> Dict[str, Any]:
    """Update vehicle live coordinates for a shared trip tracking session."""
    data = _LOCAL_TRACKING_STORE.get(token)
    if not data:
        try:
            cached = await redis_client.get(f"trip_track:{token}")
            if cached:
                data = json.loads(cached)
        except Exception:
            pass

    if not data:
        raise HTTPException(status_code=404, detail="Tracking token not found")

    data["current_lat"] = lat
    data["current_lng"] = lng
    data["last_updated"] = datetime.now(timezone.utc).isoformat()
    _LOCAL_TRACKING_STORE[token] = data

    try:
        await redis_client.set(f"trip_track:{token}", json.dumps(data), ex=21600)
    except Exception:
        pass

    return {"status": "updated", "current_lat": lat, "current_lng": lng}
