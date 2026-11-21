"""Administrative endpoints (Module 11: Administration & Moderation)."""

from __future__ import annotations

import uuid
from typing import Any, Dict, List

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.database import get_db
from app.core.security import verify_admin_access
from app.models.journey import Journey
from app.models.match import RideMatch
from app.models.safety import Report
from app.models.user import User

router = APIRouter(prefix="/admin", tags=["admin"], dependencies=[Depends(verify_admin_access)])


@router.get("/stats")
async def get_admin_stats(db: AsyncSession = Depends(get_db)) -> Dict[str, Any]:
    """Summary metrics for the administrative dashboard."""
    user_count = await db.scalar(select(func.count(User.id))) or 0
    journey_count = await db.scalar(select(func.count(Journey.id))) or 0
    match_count = await db.scalar(select(func.count(RideMatch.id))) or 0
    report_count = await db.scalar(select(func.count(Report.id)).where(Report.is_resolved == False)) or 0  # noqa: E712

    return {
        "total_users": user_count,
        "total_journeys": journey_count,
        "total_matches_generated": match_count,
        "active_sos_alerts": 0,
        "pending_complaints": report_count,
        "platform_status": "operational",
        "pune_pilot_corridor": "Wakad - Hinjewadi - Kharadi",
    }


@router.get("/users")
async def list_admin_users(
    limit: int = 50,
    db: AsyncSession = Depends(get_db),
) -> List[Dict[str, Any]]:
    """List registered users with trust and verification status."""
    res = await db.execute(select(User).order_by(User.created_at.desc()).limit(limit))
    users = res.scalars().all()
    return [
        {
            "id": str(u.id),
            "name": u.name,
            "phone": u.phone,
            "email": u.email,
            "gender": u.gender.value if u.gender else None,
            "is_verified": u.is_verified,
            "is_active": u.is_active,
            "avg_rating": u.avg_rating,
            "total_rides": u.total_rides,
            "created_at": u.created_at.isoformat() if u.created_at else None,
        }
        for u in users
    ]


@router.put("/users/{user_id}/status")
async def toggle_user_status(
    user_id: uuid.UUID,
    is_active: bool,
    db: AsyncSession = Depends(get_db),
):
    """Suspend or activate a user account."""
    res = await db.execute(select(User).where(User.id == user_id))
    user = res.scalar_one_or_none()
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    user.is_active = is_active
    await db.commit()
    return {"id": str(user.id), "is_active": user.is_active}


@router.get("/journeys")
async def list_admin_journeys(
    limit: int = 50,
    db: AsyncSession = Depends(get_db),
) -> List[Dict[str, Any]]:
    """List recent journeys across the pilot corridors."""
    res = await db.execute(select(Journey).order_by(Journey.created_at.desc()).limit(limit))
    journeys = res.scalars().all()
    return [
        {
            "id": str(j.id),
            "user_id": str(j.user_id),
            "pickup_address": j.pickup_address,
            "destination_address": j.destination_address,
            "vehicle_category": j.vehicle_category.value if hasattr(j.vehicle_category, "value") else str(j.vehicle_category),
            "seats_available": j.seats_available,
            "departure_time": j.departure_time.isoformat() if j.departure_time else None,
            "status": j.status.value if hasattr(j.status, "value") else str(j.status),
            "created_at": j.created_at.isoformat() if j.created_at else None,
        }
        for j in journeys
    ]


@router.get("/reports")
async def list_admin_reports(
    db: AsyncSession = Depends(get_db),
) -> List[Dict[str, Any]]:
    """List safety and misconduct reports for moderation."""
    res = await db.execute(select(Report).order_by(Report.created_at.desc()).limit(20))
    reports = res.scalars().all()
    return [
        {
            "id": str(r.id),
            "reporter_id": str(r.reporter_id),
            "reported_id": str(r.reported_id),
            "group_id": str(r.group_id) if r.group_id else None,
            "reason": r.reason.value if hasattr(r.reason, "value") else str(r.reason),
            "description": r.description,
            "is_resolved": r.is_resolved,
            "created_at": r.created_at.isoformat() if r.created_at else None,
        }
        for r in reports
    ]


@router.put("/reports/{report_id}/resolve")
async def resolve_report(
    report_id: uuid.UUID,
    db: AsyncSession = Depends(get_db),
):
    """Mark a user safety report as resolved."""
    res = await db.execute(select(Report).where(Report.id == report_id))
    report = res.scalar_one_or_none()
    if not report:
        raise HTTPException(status_code=404, detail="Report not found")
    report.is_resolved = True
    await db.commit()
    return {"id": str(report.id), "is_resolved": True}


@router.get("/sos-alerts")
async def list_admin_sos_alerts() -> List[Dict[str, Any]]:
    """Return active SOS emergencies across the corridors."""
    return []
