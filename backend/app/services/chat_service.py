"""In-ride group chat and real-time messaging service."""

from __future__ import annotations

import json
import logging
import uuid
from typing import List, Optional

from fastapi import HTTPException
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from app.core.redis_client import redis_client
from app.models.communication import Message, MessageTypeEnum
from app.models.group import MemberStatusEnum, RideMember

logger = logging.getLogger(__name__)


class ChatService:
    """Manages chat persistence and real-time distribution across Redis Pub/Sub."""

    @staticmethod
    async def send_message(
        db: AsyncSession,
        group_id: uuid.UUID,
        sender_id: uuid.UUID,
        content: str,
        message_type: MessageTypeEnum = MessageTypeEnum.text,
        media_url: Optional[str] = None,
    ) -> Message:
        """Persist a message and publish to Redis pub/sub."""
        # Verify sender is member of group
        member_res = await db.execute(
            select(RideMember).where(
                RideMember.group_id == group_id,
                RideMember.user_id == sender_id,
                RideMember.status == MemberStatusEnum.accepted,
            )
        )
        if not member_res.scalar_one_or_none():
            raise HTTPException(
                status_code=403,
                detail="You must be an active member of this group to send messages",
            )

        message = Message(
            group_id=group_id,
            sender_id=sender_id,
            content=content,
            message_type=message_type,
            media_url=media_url,
        )
        db.add(message)
        await db.commit()
        await db.refresh(message)

        # Publish to Redis channel for WebSocket broadcast
        channel = f"chat:group:{group_id}"
        payload = {
            "event": "MESSAGE_RECEIVED",
            "message_id": str(message.id),
            "group_id": str(group_id),
            "sender_id": str(sender_id),
            "content": content,
            "message_type": message_type.value,
            "created_at": message.created_at.isoformat(),
        }
        await redis_client.publish(channel, json.dumps(payload))

        return message

    @staticmethod
    async def verify_membership(
        db: AsyncSession,
        group_id: uuid.UUID,
        user_id: uuid.UUID,
    ) -> bool:
        """Check if user is an accepted or pending member of the ride group."""
        res = await db.execute(
            select(RideMember).where(
                RideMember.group_id == group_id,
                RideMember.user_id == user_id,
                RideMember.status.in_([MemberStatusEnum.accepted, MemberStatusEnum.pending]),
            )
        )
        return res.scalar_one_or_none() is not None

    @staticmethod
    async def get_messages(
        db: AsyncSession,
        group_id: uuid.UUID,
        limit: int = 50,
        before_id: Optional[uuid.UUID] = None,
    ) -> List[Message]:
        """Fetch chat history for a group."""
        query = (
            select(Message)
            .where(Message.group_id == group_id, Message.is_deleted == False)  # noqa: E712
            .order_by(Message.created_at.desc())
            .limit(limit)
        )
        res = await db.execute(query)
        messages = list(res.scalars().all())
        messages.reverse()  # chronological order
        return messages
