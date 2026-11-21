"""Ola Maps Enterprise Engine Integration.

Provides live Indian road routing, hyper-accurate distance, duration,
turn-by-turn maneuvers, and polyline directly from Ola Maps suite (api.olamaps.io).
"""

from __future__ import annotations

import logging
from typing import Any, Dict, List, Optional, Tuple

from app.core.config import settings
from app.services.ola_maps_service import ola_maps_service

logger = logging.getLogger(__name__)


class OlaMapsEngine:
    """Client for Ola Maps Navigation and Routing engine."""

    name = "ola_maps"
    display_name = "Ola Maps Enterprise Routing"
    provider_url = "https://maps.olakrutrim.com"

    @classmethod
    async def get_route(
        cls,
        origin_lat: float,
        origin_lng: float,
        dest_lat: float,
        dest_lng: float,
        vehicle_category: str = "cab",
    ) -> Optional[Dict[str, Any]]:
        """Fetch live route via Ola Maps Directions API."""
        if not settings.OLA_MAPS_API_KEY:
            return None

        mode = "two-wheeler" if vehicle_category in ("moto", "bike") else "driving"
        res = await ola_maps_service.get_directions(
            origin_lat=origin_lat,
            origin_lng=origin_lng,
            dest_lat=dest_lat,
            dest_lng=dest_lng,
            mode=mode,
        )
        return res

    @classmethod
    async def get_distance_matrix(
        cls,
        origins: List[Tuple[float, float]],
        destinations: List[Tuple[float, float]],
        vehicle_category: str = "cab",
    ) -> Optional[Dict[str, Any]]:
        """Fetch matrix distances and travel times via Ola Maps."""
        if not settings.OLA_MAPS_API_KEY:
            return None

        mode = "two-wheeler" if vehicle_category in ("moto", "bike") else "driving"
        return await ola_maps_service.get_distance_matrix(origins, destinations, mode=mode)
