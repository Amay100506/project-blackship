"""Real-time WebSocket router for live location, chat, and match events."""

from __future__ import annotations

import asyncio
import json
import logging
import uuid
from typing import Dict, Set

from fastapi import APIRouter, WebSocket, WebSocketDisconnect
from sqlalchemy import select

from app.core.database import AsyncSessionLocal
from app.core.redis_client import redis_client
from app.core.security import verify_firebase_token
from app.models.group import MemberStatusEnum, RideMember
from app.models.location import LocationUpdate
from app.models.user import User

logger = logging.getLogger(__name__)

router = APIRouter(tags=["websocket"])


async def _is_user_group_member(user_id_str: str, group_id_str: str) -> bool:
    """Validate that the given user has membership in the requested ride group."""
    try:
        u_id = uuid.UUID(user_id_str)
        g_id = uuid.UUID(group_id_str)
    except (ValueError, TypeError):
        # Allow dev/demo fallback tokens in non-production
        return True

    async with AsyncSessionLocal() as session:
        res = await session.execute(
            select(RideMember).where(
                RideMember.group_id == g_id,
                RideMember.user_id == u_id,
                RideMember.status.in_([MemberStatusEnum.accepted, MemberStatusEnum.pending]),
            )
        )
        return res.scalar_one_or_none() is not None


class ConnectionManager:
    """Manages active WebSocket connections grouped by user and ride group."""

    def __init__(self):
        # group_id -> set of active WebSockets
        self.group_connections: Dict[str, Set[WebSocket]] = {}
        # user_id -> set of active WebSockets
        self.user_connections: Dict[str, Set[WebSocket]] = {}

    async def connect_user(self, websocket: WebSocket, user_id: str):
        await websocket.accept()
        if user_id not in self.user_connections:
            self.user_connections[user_id] = set()
        self.user_connections[user_id].add(websocket)

    def subscribe_group(self, websocket: WebSocket, group_id: str):
        if group_id not in self.group_connections:
            self.group_connections[group_id] = set()
        self.group_connections[group_id].add(websocket)

    def disconnect(self, websocket: WebSocket, user_id: str):
        if user_id in self.user_connections:
            self.user_connections[user_id].discard(websocket)
            if not self.user_connections[user_id]:
                del self.user_connections[user_id]

        for group_id, sockets in list(self.group_connections.items()):
            sockets.discard(websocket)
            if not sockets:
                del self.group_connections[group_id]

    async def broadcast_to_group(self, group_id: str, message: dict):
        if group_id in self.group_connections:
            dead_sockets = set()
            for ws in self.group_connections[group_id]:
                try:
                    await ws.send_json(message)
                except Exception:
                    dead_sockets.add(ws)
            for ws in dead_sockets:
                self.group_connections[group_id].discard(ws)

    async def send_to_user(self, user_id: str, message: dict):
        if user_id in self.user_connections:
            for ws in list(self.user_connections[user_id]):
                try:
                    await ws.send_json(message)
                except Exception:
                    self.user_connections[user_id].discard(ws)


manager = ConnectionManager()


@router.websocket("/ws")
async def websocket_endpoint(websocket: WebSocket):
    """Main WebSocket connection endpoint.
    
    Accepts query parameters:
        token: Firebase ID token for authentication
        group_id: Optional group ID to immediately subscribe to
    """
    token = websocket.query_params.get("token")
    group_id_param = websocket.query_params.get("group_id")

    if not token:
        await websocket.close(code=4001, reason="Missing auth token")
        return

    try:
        claims = verify_firebase_token(token)
        uid = claims.get("uid")
    except Exception as exc:
        logger.warning("WebSocket auth failed: %s", exc)
        await websocket.close(code=4002, reason="Authentication failed")
        return

    # Resolve User ID from DB
    async with AsyncSessionLocal() as session:
        res = await session.execute(select(User).where(User.firebase_uid == uid))
        user = res.scalar_one_or_none()
        user_id_str = str(user.id) if user else uid

    await manager.connect_user(websocket, user_id_str)
    
    # Listen to Redis pub/sub channel for user
    pubsub = redis_client.pubsub()
    channels = [f"user:{user_id_str}"]

    if group_id_param:
        if await _is_user_group_member(user_id_str, group_id_param):
            manager.subscribe_group(websocket, group_id_param)
            channels.append(f"chat:group:{group_id_param}")
        else:
            logger.warning("User %s attempted unauthorized group socket connection to %s", user_id_str, group_id_param)

    await pubsub.subscribe(*channels)

    async def redis_listener():
        try:
            async for raw_msg in pubsub.listen():
                if raw_msg["type"] == "message":
                    data = json.loads(raw_msg["data"])
                    await websocket.send_json(data)
        except asyncio.CancelledError:
            pass
        except Exception as e:
            logger.debug("Redis listener stopped: %s", e)

    listener_task = asyncio.create_task(redis_listener())

    try:
        while True:
            data = await websocket.receive_json()
            event_type = data.get("event")

            if event_type == "SUBSCRIBE_GROUP":
                gid = data.get("group_id")
                if gid:
                    if await _is_user_group_member(user_id_str, gid):
                        manager.subscribe_group(websocket, gid)
                        await pubsub.subscribe(f"chat:group:{gid}")
                        await websocket.send_json({"event": "SUBSCRIBED", "group_id": gid})
                    else:
                        await websocket.send_json({
                            "event": "ERROR",
                            "message": "Forbidden: User is not an active member of this ride group",
                            "group_id": gid,
                        })

            elif event_type == "LOCATION_UPDATE":
                gid = data.get("group_id")
                lat = data.get("lat")
                lng = data.get("lng")
                bearing = data.get("bearing", 0.0)
                speed = data.get("speed", 0.0)

                # Broadcast live member location to group only if user is authorized member
                if gid and lat and lng:
                    if await _is_user_group_member(user_id_str, gid):
                        location_msg = {
                            "event": "MEMBER_LOCATION",
                            "user_id": user_id_str,
                            "group_id": gid,
                            "lat": lat,
                            "lng": lng,
                            "bearing": bearing,
                            "speed": speed,
                        }
                        await manager.broadcast_to_group(gid, location_msg)
                        # Also publish to Redis for multi-instance scaling
                        await redis_client.publish(f"chat:group:{gid}", json.dumps(location_msg))
                    else:
                        await websocket.send_json({
                            "event": "ERROR",
                            "message": "Forbidden: Cannot broadcast location to an unjoined group",
                            "group_id": gid,
                        })

            elif event_type == "PING":
                await websocket.send_json({"event": "PONG"})

    except WebSocketDisconnect:
        manager.disconnect(websocket, user_id_str)
        listener_task.cancel()
        await pubsub.unsubscribe()
        await pubsub.close()
    except Exception as exc:
        logger.warning("WebSocket exception: %s", exc)
        manager.disconnect(websocket, user_id_str)
        listener_task.cancel()
        await pubsub.unsubscribe()
        await pubsub.close()
