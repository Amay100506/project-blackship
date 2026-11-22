"""Application configuration via Pydantic Settings."""

from __future__ import annotations

from functools import lru_cache
from typing import List

from pydantic import field_validator
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    """All application settings read from environment variables or .env file."""

    model_config = SettingsConfigDict(
        env_file=".env",
        env_file_encoding="utf-8",
        case_sensitive=False,
        extra="ignore",
    )

    # ── Database ───────────────────────────────────────────────────────────────
    DATABASE_URL: str = (
        "postgresql+asyncpg://blackship:secret@localhost:5432/blackship_db"
    )
    DB_POOL_SIZE: int = 20
    DB_MAX_OVERFLOW: int = 10
    DB_POOL_TIMEOUT: int = 30
    DB_POOL_RECYCLE: int = 1800  # Recycle idle pooled connections after 30 min

    # ── Redis ──────────────────────────────────────────────────────────────────
    REDIS_URL: str = "redis://localhost:6379/0"

    # ── Firebase ───────────────────────────────────────────────────────────────
    FIREBASE_PROJECT_ID: str = "black-ship-97637"
    FIREBASE_CREDENTIALS_PATH: str = ""  # empty → use ADC

    # ── Open-Source Geospatial & Routing Ecosystem ─────────────────────────────
    # Supports: OSRM, Valhalla, GraphHopper, and MOTIS (Intermodal Public Transit)
    ROUTING_ENGINE: str = "hybrid_open_source"  # "hybrid_open_source", "osrm", "valhalla", "graphhopper", "motis"
    OSRM_BASE_URL: str = "https://router.project-osrm.org"
    VALHALLA_BASE_URL: str = "https://valhalla1.openstreetmap.de"
    GRAPHHOPPER_BASE_URL: str = "https://graphhopper.com/api/1"
    GRAPHHOPPER_API_KEY: str = ""  # optional if self-hosted
    MOTIS_BASE_URL: str = "https://motis-project.de"
    MOTIS_INTERMODAL_ENABLED: bool = True
    NOMINATIM_BASE_URL: str = "https://nominatim.openstreetmap.org"

    # ── Google Maps (Optional Fallback) ────────────────────────────────────────
    GOOGLE_MAPS_API_KEY: str = ""

    # ── App Security & Open-Source Auth ────────────────────────────────────────
    SECRET_KEY: str = "blackship_super_secret_jwt_hmac_key_2026_production"
    ENVIRONMENT: str = "development"
    AUTH_PROVIDER: str = "self_hosted"  # "self_hosted" (open source JWT) or "firebase"
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 60 * 24  # 24 h
    ADMIN_API_KEY: str = "blackship_admin_dev_secret_key"

    # ── Observability ──────────────────────────────────────────────────────────
    SENTRY_DSN: str = ""

    PROJECT_NAME: str = "White Ship"
    DEBUG: bool = True

    # ── Matching Thresholds ────────────────────────────────────────────────────
    MAX_PICKUP_DISTANCE_KM: float = 1.5
    MAX_DESTINATION_DISTANCE_KM: float = 2.0
    MAX_DETOUR_MINUTES: float = 15.0
    MIN_MATCH_SCORE: float = 60.0
    MAX_DEPARTURE_GAP_MINUTES: float = 20.0
    MAX_TIME_GAP_MINUTES: float = 20.0
    MIN_ROUTE_OVERLAP_PCT: float = 30.0

    # ── Algorithm Weights (M = 0.20P + 0.20D + 0.25R + 0.15T + 0.20S) ─────────
    WEIGHT_PICKUP: float = 0.20
    WEIGHT_DESTINATION: float = 0.20
    WEIGHT_ROUTE_OVERLAP: float = 0.25
    WEIGHT_TIME_COMPATIBILITY: float = 0.15
    WEIGHT_SAVINGS: float = 0.20

    # ── Fare ───────────────────────────────────────────────────────────────────
    BASE_FARE_INR: float = 25.0
    PER_KM_RATE_INR: float = 12.0

    # ── Mobility Partner API Credentials (Backend Only - Never exposed to client)
    UBER_CLIENT_ID: str = ""
    UBER_CLIENT_SECRET: str = ""
    UBER_SERVER_TOKEN: str = ""
    OLA_API_KEY: str = "SU7P5QvBqSycIUR9bqt0sJ8QsofxHYcBq43BiRQf"
    RAPIDO_API_KEY: str = ""

    # ── Ola Maps Enterprise Suite ──────────────────────────────────────────────
    OLA_MAPS_API_KEY: str = "SU7P5QvBqSycIUR9bqt0sJ8QsofxHYcBq43BiRQf"
    OLA_MAPS_CLIENT_ID: str = "b4bec890-4790-4bac-b050-5d0b016b806c"
    OLA_MAPS_CLIENT_SECRET: str = "f1dec492e8554d2dbc33e6e5c27d848b"
    OLA_MAPS_BASE_URL: str = "https://api.olamaps.io"

    # ── CORS ───────────────────────────────────────────────────────────────────
    ALLOWED_ORIGINS: str = "http://localhost:3000,http://localhost:8081"

    @property
    def allowed_origins_list(self) -> List[str]:
        return [o.strip() for o in self.ALLOWED_ORIGINS.split(",") if o.strip()]

    @property
    def is_production(self) -> bool:
        return self.ENVIRONMENT.lower() == "production"


@lru_cache
def get_settings() -> Settings:
    """Return cached Settings singleton."""
    return Settings()


settings = get_settings()
