"""Ride group formation, coordination, and membership endpoints."""

from __future__ import annotations

import uuid
from typing import List

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.ext.asyncio import AsyncSession

from app.api.v1.routers.users import get_current_db_user
from app.core.database import get_db
from app.models.user import User
from app.schemas.schemas import GroupCreate, GroupResponse, MemberResponse
from app.services.group_service import GroupService

router = APIRouter(prefix="/groups", tags=["groups"])


@router.post("", response_model=GroupResponse, status_code=status.HTTP_201_CREATED)
async def create_ride_group(
    payload: GroupCreate,
    user: User = Depends(get_current_db_user),
    db: AsyncSession = Depends(get_db),
):
    """Initiate a ride group from an accepted match."""
    if not payload.match_id:
        raise HTTPException(status_code=400, detail="match_id is required to form a group")

    group = await GroupService.create_group_from_match(
        db=db,
        match_id=payload.match_id,
        creator_user_id=user.id,
        name=payload.name,
        max_members=payload.max_members,
    )
    return group


@router.get("/{group_id}", response_model=GroupResponse)
async def get_group_details(
    group_id: uuid.UUID,
    user: User = Depends(get_current_db_user),
    db: AsyncSession = Depends(get_db),
):
    """Retrieve group details and active status."""
    group = await GroupService.get_group(db=db, group_id=group_id)
    if not group:
        raise HTTPException(status_code=404, detail="Ride group not found")
    if not any(m.user_id == user.id for m in group.members) and not getattr(user, "is_admin", False):
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Forbidden: You are not a member of this ride group")
    return group


@router.get("/{group_id}/members", response_model=List[MemberResponse])
async def list_group_members(
    group_id: uuid.UUID,
    user: User = Depends(get_current_db_user),
    db: AsyncSession = Depends(get_db),
):
    """List members belonging to a ride group."""
    group = await GroupService.get_group(db=db, group_id=group_id)
    if not group:
        raise HTTPException(status_code=404, detail="Ride group not found")
    if not any(m.user_id == user.id for m in group.members) and not getattr(user, "is_admin", False):
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Forbidden: You are not a member of this ride group")
    return group.members


@router.post("/{group_id}/accept", response_model=MemberResponse)
async def accept_group_invitation(
    group_id: uuid.UUID,
    user: User = Depends(get_current_db_user),
    db: AsyncSession = Depends(get_db),
):
    """Accept invitation or match request to join the ride group."""
    return await GroupService.respond_to_request(db=db, group_id=group_id, user_id=user.id, accept=True)


@router.post("/{group_id}/decline", response_model=MemberResponse)
async def decline_group_invitation(
    group_id: uuid.UUID,
    user: User = Depends(get_current_db_user),
    db: AsyncSession = Depends(get_db),
):
    """Decline invitation to join the ride group."""
    return await GroupService.respond_to_request(db=db, group_id=group_id, user_id=user.id, accept=False)


@router.delete("/{group_id}/leave", status_code=status.HTTP_204_NO_CONTENT)
async def leave_ride_group(
    group_id: uuid.UUID,
    user: User = Depends(get_current_db_user),
    db: AsyncSession = Depends(get_db),
):
    """Leave group before departure."""
    await GroupService.leave_group(db=db, group_id=group_id, user_id=user.id)
    return None
