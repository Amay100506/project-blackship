"""Community endpoints (Module 12: Communities & Trust Circles)."""

from __future__ import annotations

import uuid
from typing import List

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.api.v1.routers.users import get_current_db_user
from app.core.database import get_db
from app.models.community import (
    Community,
    CommunityMember,
    CommunityMemberRoleEnum,
    CommunityTypeEnum,
)
from app.models.user import User
from app.schemas.schemas import CommunityCreate, CommunityJoinRequest, CommunityResponse

router = APIRouter(prefix="/communities", tags=["communities"])


@router.get("/", response_model=List[CommunityResponse])
async def list_communities(
    is_public: bool = True,
    db: AsyncSession = Depends(get_db),
):
    """List available communities (corporate parks, residential societies, universities)."""
    stmt = select(Community).order_by(Community.member_count.desc())
    if is_public:
        stmt = stmt.where(Community.is_public == True)  # noqa: E712
    res = await db.execute(stmt)
    communities = res.scalars().all()
    return [
        CommunityResponse(
            id=c.id,
            name=c.name,
            description=c.description,
            community_type=c.community_type.value if hasattr(c.community_type, "value") else str(c.community_type),
            invite_code=c.invite_code if c.is_public else None,
            is_public=c.is_public,
            member_count=c.member_count,
            created_at=c.created_at,
        )
        for c in communities
    ]


@router.post("/", response_model=CommunityResponse, status_code=status.HTTP_201_CREATED)
async def create_community(
    payload: CommunityCreate,
    user: User = Depends(get_current_db_user),
    db: AsyncSession = Depends(get_db),
):
    """Create a verified community / trust circle."""
    try:
        ctype = CommunityTypeEnum(payload.community_type)
    except ValueError:
        ctype = CommunityTypeEnum.corporate

    community = Community(
        name=payload.name,
        description=payload.description,
        community_type=ctype,
        invite_code=payload.invite_code,
        is_public=payload.is_public,
        member_count=1,
    )
    db.add(community)
    await db.flush()

    member = CommunityMember(
        community_id=community.id,
        user_id=user.id,
        role=CommunityMemberRoleEnum.admin,
    )
    db.add(member)
    await db.commit()
    await db.refresh(community)

    return CommunityResponse(
        id=community.id,
        name=community.name,
        description=community.description,
        community_type=community.community_type.value if hasattr(community.community_type, "value") else str(community.community_type),
        invite_code=community.invite_code,
        is_public=community.is_public,
        member_count=community.member_count,
        created_at=community.created_at,
    )


@router.post("/{community_id}/join", status_code=status.HTTP_200_OK)
async def join_community(
    community_id: uuid.UUID,
    payload: CommunityJoinRequest = CommunityJoinRequest(),
    user: User = Depends(get_current_db_user),
    db: AsyncSession = Depends(get_db),
):
    """Join a community using community ID and optional invite code."""
    res = await db.execute(select(Community).where(Community.id == community_id))
    comm = res.scalar_one_or_none()
    if not comm:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Community not found")

    if not comm.is_public:
        if comm.invite_code and comm.invite_code != payload.invite_code:
            raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Invalid invite code")

    # Check if already a member
    mem_res = await db.execute(
        select(CommunityMember).where(
            CommunityMember.community_id == community_id,
            CommunityMember.user_id == user.id,
        )
    )
    if mem_res.scalar_one_or_none():
        return {"message": "Already a member", "community_id": str(community_id)}

    member = CommunityMember(
        community_id=community_id,
        user_id=user.id,
        role=CommunityMemberRoleEnum.member,
    )
    db.add(member)
    comm.member_count += 1
    await db.commit()

    return {"message": "Successfully joined community", "community_id": str(community_id)}


@router.delete("/{community_id}/leave", status_code=status.HTTP_200_OK)
async def leave_community(
    community_id: uuid.UUID,
    user: User = Depends(get_current_db_user),
    db: AsyncSession = Depends(get_db),
):
    """Leave a community."""
    res = await db.execute(
        select(CommunityMember).where(
            CommunityMember.community_id == community_id,
            CommunityMember.user_id == user.id,
        )
    )
    member = res.scalar_one_or_none()
    if not member:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Not a member of this community")

    await db.delete(member)
    comm_res = await db.execute(select(Community).where(Community.id == community_id))
    comm = comm_res.scalar_one_or_none()
    if comm and comm.member_count > 0:
        comm.member_count -= 1
    await db.commit()

    return {"message": "Left community"}
