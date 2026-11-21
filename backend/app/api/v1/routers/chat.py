"""Group chat and message history endpoints."""

from __future__ import annotations

import uuid
from typing import List, Optional

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy.ext.asyncio import AsyncSession

from app.api.v1.routers.users import get_current_db_user
from app.core.database import get_db
from app.models.user import User
from app.schemas.schemas import MessageCreate, MessageResponse
from app.services.chat_service import ChatService

router = APIRouter(prefix="/chat", tags=["chat"])


@router.get("/{group_id}/messages", response_model=List[MessageResponse])
async def get_chat_history(
    group_id: uuid.UUID,
    limit: int = Query(50, ge=1, le=100),
    before_id: Optional[uuid.UUID] = Query(None),
    user: User = Depends(get_current_db_user),
    db: AsyncSession = Depends(get_db),
):
    """Retrieve chat message history for an active ride group."""
    is_member = await ChatService.verify_membership(db, group_id, user.id)
    if not is_member and not getattr(user, "is_admin", False):
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Forbidden: You are not a member of this ride group")
    return await ChatService.get_messages(db=db, group_id=group_id, limit=limit, before_id=before_id)


@router.post("/{group_id}/messages", response_model=MessageResponse, status_code=status.HTTP_201_CREATED)
async def post_message(
    group_id: uuid.UUID,
    payload: MessageCreate,
    user: User = Depends(get_current_db_user),
    db: AsyncSession = Depends(get_db),
):
    """Send a message to the group chat (alternative to WebSocket)."""
    return await ChatService.send_message(
        db=db,
        group_id=group_id,
        sender_id=user.id,
        content=payload.content,
        message_type=payload.message_type,
        media_url=payload.media_url,
    )
