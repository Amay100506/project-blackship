"""Master API v1 router combining all domain endpoints."""

from __future__ import annotations

from fastapi import APIRouter

from app.api.v1.routers.admin import router as admin_router
from app.api.v1.routers.auth import router as auth_router
from app.api.v1.routers.chat import router as chat_router
from app.api.v1.routers.communities import router as communities_router
from app.api.v1.routers.commutes import router as commutes_router
from app.api.v1.routers.corridors import router as corridors_router
from app.api.v1.routers.fare import router as fare_router
from app.api.v1.routers.fare_intelligence import router as fare_intelligence_router
from app.api.v1.routers.groups import router as groups_router
from app.api.v1.routers.journeys import router as journeys_router
from app.api.v1.routers.matches import router as matches_router
from app.api.v1.routers.open_source_mobility import router as open_source_mobility_router
from app.api.v1.routers.safety import router as safety_router
from app.api.v1.routers.savings import router as savings_router
from app.api.v1.routers.users import router as users_router
from app.api.v1.routers.websocket import router as websocket_router

api_v1_router = APIRouter(prefix="/api/v1")

api_v1_router.include_router(auth_router)
api_v1_router.include_router(users_router)
api_v1_router.include_router(journeys_router)
api_v1_router.include_router(matches_router)
api_v1_router.include_router(groups_router)
api_v1_router.include_router(fare_router)
api_v1_router.include_router(fare_intelligence_router)
api_v1_router.include_router(open_source_mobility_router)
api_v1_router.include_router(chat_router)
api_v1_router.include_router(safety_router)
api_v1_router.include_router(savings_router)
api_v1_router.include_router(commutes_router)
api_v1_router.include_router(communities_router)
api_v1_router.include_router(corridors_router)
api_v1_router.include_router(admin_router)

# Also expose websocket router at root level
ws_router = websocket_router
