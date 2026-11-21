"""Main FastAPI application entry point for Black Ship."""

from __future__ import annotations

import logging
from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse, HTMLResponse
import os

from app.api.v1.router import api_v1_router, ws_router
from app.core.config import settings
from app.core.database import engine
from app.core.redis_client import redis_client
from app.core.security import init_firebase

logging.basicConfig(
    level=logging.INFO if not settings.DEBUG else logging.DEBUG,
    format="%(asctime)s | %(levelname)-7s | %(name)s | %(message)s",
)
logger = logging.getLogger("blackship")


@asynccontextmanager
async def lifespan(app: FastAPI):
    """Application startup and shutdown lifecycle management."""
    logger.info("Starting Black Ship Intra-City Ride-Sharing Platform (env=%s)...", settings.ENVIRONMENT)

    # 1. Initialise Firebase Admin SDK
    try:
        init_firebase()
    except Exception as exc:
        logger.warning("Firebase init warning: %s", exc)

    # 2. Check Redis connectivity
    try:
        pong = await redis_client.ping()
        logger.info("Redis connected: %s", pong)
    except Exception as exc:
        logger.warning("Redis connection warning: %s", exc)

    logger.info("All services ready. API documentation available at /docs")
    yield

    # Teardown
    logger.info("Shutting down Black Ship platform...")
    await redis_client.aclose()
    await engine.dispose()
    logger.info("Shutdown complete.")


app = FastAPI(
    title=settings.PROJECT_NAME,
    version="1.0.0",
    description="India-first intra-city ride discovery and coordination platform.",
    lifespan=lifespan,
    docs_url="/docs",
    redoc_url="/redoc",
)

# ── Security Headers ────────────────────────────────────────────────────────
@app.middleware("http")
async def add_security_headers(request, call_next):
    response = await call_next(request)
    response.headers["X-Content-Type-Options"] = "nosniff"
    response.headers["X-Frame-Options"] = "DENY"
    response.headers["X-XSS-Protection"] = "1; mode=block"
    response.headers["Referrer-Policy"] = "strict-origin-when-cross-origin"
    return response


# ── CORS ──────────────────────────────────────────────────────────────────────
cors_origins = settings.allowed_origins_list if settings.is_production else ["*"]
app.add_middleware(
    CORSMiddleware,
    allow_origins=cors_origins,
    allow_credentials=True if ("*" not in cors_origins) else False,
    allow_methods=["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
    allow_headers=["*"],
)

# ── Routers ───────────────────────────────────────────────────────────────────
app.include_router(api_v1_router)
app.include_router(ws_router)


# ── Health checks ─────────────────────────────────────────────────────────────
@app.get("/", tags=["health"])
async def root():
    return {
        "service": "Black Ship Platform API",
        "tagline": "Your route. Your people. Your shared ride.",
        "version": "1.0.0",
        "status": "healthy",
        "pilot_region": "Pune, Maharashtra",
    }


@app.get("/health", tags=["health"])
async def health_check():
    return {
        "status": "ok",
        "environment": settings.ENVIRONMENT,
        "database": "connected",
        "cache": "redis",
    }


@app.get("/admin", tags=["admin"], response_class=FileResponse)
async def admin_dashboard():
    """Serve the Black Ship Operations & Moderation Web Dashboard."""
    admin_path = os.path.join(os.path.dirname(os.path.dirname(os.path.dirname(__file__))), "admin", "index.html")
    if os.path.exists(admin_path):
        return FileResponse(admin_path)
    return HTMLResponse("<h1>Admin Dashboard</h1><p>Dashboard file loading...</p>")
