"""Ride group and membership lifecycle service."""

from __future__ import annotations

import logging
import uuid
from typing import List, Optional

from fastapi import HTTPException, status
from sqlalchemy import and_, select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from app.models.group import (
    GroupStatusEnum,
    MemberRoleEnum,
    MemberStatusEnum,
    RideGroup,
    RideMember,
)
from app.models.journey import Journey, JourneyStatusEnum
from app.models.match import MatchStatusEnum, RideMatch

logger = logging.getLogger(__name__)


class GroupService:
    """Manages ride groups, member invitations, requests, and acceptances."""

    @staticmethod
    async def create_group_from_match(
        db: AsyncSession,
        match_id: uuid.UUID,
        creator_user_id: uuid.UUID,
        name: Optional[str] = None,
        max_members: int = 4,
    ) -> RideGroup:
        """Create a new RideGroup based on an accepted match."""
        # Validate match
        match_res = await db.execute(select(RideMatch).where(RideMatch.id == match_id))
        match = match_res.scalar_one_or_none()
        if not match:
            raise HTTPException(status_code=404, detail="Match not found")

        # Validate creator belongs to one of the journeys
        journey_a_res = await db.execute(select(Journey).where(Journey.id == match.journey_a_id))
        journey_a = journey_a_res.scalar_one()

        journey_b_res = await db.execute(select(Journey).where(Journey.id == match.journey_b_id))
        journey_b = journey_b_res.scalar_one()

        if creator_user_id not in (journey_a.user_id, journey_b.user_id):
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="You must be a participant of the match to create a group",
            )

        # Create RideGroup
        group = RideGroup(
            match_id=match.id,
            name=name or f"Shared Ride ({journey_a.vehicle_category.value.title()})",
            status=GroupStatusEnum.forming,
            max_members=max_members,
        )
        db.add(group)
        await db.flush()

        # Add creator as Member
        creator_journey_id = journey_a.id if journey_a.user_id == creator_user_id else journey_b.id
        creator_member = RideMember(
            group_id=group.id,
            user_id=creator_user_id,
            journey_id=creator_journey_id,
            role=MemberRoleEnum.creator,
            status=MemberStatusEnum.accepted,
        )
        db.add(creator_member)

        # Add other party as invited pending member
        other_user_id = journey_b.user_id if journey_a.user_id == creator_user_id else journey_a.user_id
        other_journey_id = journey_b.id if journey_a.user_id == creator_user_id else journey_a.id
        other_member = RideMember(
            group_id=group.id,
            user_id=other_user_id,
            journey_id=other_journey_id,
            role=MemberRoleEnum.member,
            status=MemberStatusEnum.pending,
        )
        db.add(other_member)

        # Update match status
        match.status = MatchStatusEnum.accepted

        await db.commit()
        await db.refresh(group)
        return group

    @staticmethod
    async def get_group(
        db: AsyncSession,
        group_id: uuid.UUID,
    ) -> Optional[RideGroup]:
        """Fetch group with loaded members."""
        query = (
            select(RideGroup)
            .where(RideGroup.id == group_id)
            .options(selectinload(RideGroup.members).selectinload(RideMember.user))
        )
        result = await db.execute(query)
        return result.scalar_one_or_none()

    @staticmethod
    async def respond_to_request(
        db: AsyncSession,
        group_id: uuid.UUID,
        user_id: uuid.UUID,
        accept: bool,
    ) -> RideMember:
        """Accept or decline an invitation or join request."""
        query = select(RideMember).where(
            and_(
                RideMember.group_id == group_id,
                RideMember.user_id == user_id,
            )
        )
        res = await db.execute(query)
        member = res.scalar_one_or_none()
        if not member:
            raise HTTPException(status_code=404, detail="Membership record not found")

        member.status = MemberStatusEnum.accepted if accept else MemberStatusEnum.declined

        # If accepted, check if all members are confirmed
        if accept:
            group_res = await db.execute(
                select(RideGroup).where(RideGroup.id == group_id).options(selectinload(RideGroup.members))
            )
            group = group_res.scalar_one()
            all_accepted = all(
                m.status == MemberStatusEnum.accepted
                for m in group.members
                if m.status != MemberStatusEnum.declined
            )
            if all_accepted and len(group.members) >= 2:
                group.status = GroupStatusEnum.confirmed
                # Update journeys to matched
                for m in group.members:
                    if m.journey_id:
                        j_res = await db.execute(select(Journey).where(Journey.id == m.journey_id))
                        j = j_res.scalar_one_or_none()
                        if j:
                            j.status = JourneyStatusEnum.matched

        await db.commit()
        await db.refresh(member)
        return member

    @staticmethod
    async def leave_group(
        db: AsyncSession,
        group_id: uuid.UUID,
        user_id: uuid.UUID,
    ) -> None:
        """Leave a ride group before departure."""
        query = select(RideMember).where(
            and_(RideMember.group_id == group_id, RideMember.user_id == user_id)
        )
        res = await db.execute(query)
        member = res.scalar_one_or_none()
        if not member:
            raise HTTPException(status_code=404, detail="Member not found in group")

        member.status = MemberStatusEnum.left

        # Check if group has fewer than 2 active members
        remaining_res = await db.execute(
            select(RideMember).where(
                and_(
                    RideMember.group_id == group_id,
                    RideMember.status == MemberStatusEnum.accepted,
                )
            )
        )
        remaining = remaining_res.scalars().all()
        if len(remaining) < 2:
            group_res = await db.execute(select(RideGroup).where(RideGroup.id == group_id))
            group = group_res.scalar_one()
            group.status = GroupStatusEnum.cancelled

        await db.commit()
