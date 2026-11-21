"""OSRM (Open Source Routing Machine) Engine Integration.
GitHub: https://github.com/Project-OSRM/osrm-backend

High-performance C++ routing engine for OpenStreetMap road networks.
Provides shortest path routing, distance/duration matrix, and GPS map matching.
"""

from __future__ import annotations

import logging
from typing import Any, Dict, List, Optional, Tuple

import httpx

from app.core.config import settings
from app.utils.geo import haversine

logger = logging.getLogger(__name__)


class OSRMEngine:
    """Client for Project-OSRM/osrm-backend services."""

    name = "osrm"
    display_name = "OSRM (Open Source Routing Machine)"
    github_url = "https://github.com/Project-OSRM/osrm-backend"

    @classmethod
    def get_base_url(cls) -> str:
        return settings.OSRM_BASE_URL.rstrip("/")

    @classmethod
    async def get_route(
        cls,
        origin_lat: float,
        origin_lng: float,
        dest_lat: float,
        dest_lng: float,
        profile: str = "driving",  # "driving", "bike", "foot"
    ) -> Optional[Dict[str, Any]]:
        """Fetch real road network routing via OSRM."""
        url = f"{cls.get_base_url()}/route/v1/{profile}/{origin_lng},{origin_lat};{dest_lng},{dest_lat}"
        params = {
            "overview": "full",
            "geometries": "polyline",
            "steps": "true",
            "annotations": "distance,duration",
        }
        headers = {"User-Agent": "MyWhiteShip-OSRM-Client/1.0"}

        try:
            async with httpx.AsyncClient(timeout=4.5) as client:
                res = await client.get(url, params=params, headers=headers)
                if res.status_code == 200:
                    data = res.json()
                    if data.get("code") == "Ok" and data.get("routes"):
                        route = data["routes"][0]
                        dist_km = route["distance"] / 1000.0
                        duration_min = route["duration"] / 60.0

                        steps_summary = []
                        for leg in route.get("legs", []):
                            for step in leg.get("steps", []):
                                name = step.get("name")
                                if name and name not in steps_summary:
                                    steps_summary.append(name)

                        return {
                            "engine": cls.name,
                            "display_name": cls.display_name,
                            "distance_km": round(dist_km, 2),
                            "duration_minutes": round(duration_min, 1),
                            "overview_polyline": route.get("geometry", ""),
                            "summary": " via " + ", ".join(steps_summary[:2]) if steps_summary else "OSM Road Network",
                            "confidence": 1.0,
                        }
        except Exception as exc:
            logger.debug("[OSRM] Call failed: %s", exc)
        return None

    @classmethod
    async def get_matrix(
        cls,
        coordinates: List[Tuple[float, float]],  # list of (lat, lng)
        profile: str = "driving",
    ) -> Optional[Dict[str, Any]]:
        """Fetch distance and duration matrix table for batch co-commuter matching."""
        if len(coordinates) < 2:
            return None

        coord_str = ";".join([f"{lon},{lat}" for lat, lon in coordinates])
        url = f"{cls.get_base_url()}/table/v1/{profile}/{coord_str}"
        params = {"annotations": "distance,duration"}
        headers = {"User-Agent": "MyWhiteShip-OSRM-Client/1.0"}

        try:
            async with httpx.AsyncClient(timeout=5.0) as client:
                res = await client.get(url, params=params, headers=headers)
                if res.status_code == 200:
                    data = res.json()
                    if data.get("code") == "Ok":
                        return {
                            "engine": cls.name,
                            "distances": data.get("distances"),
                            "durations": data.get("durations"),
                        }
        except Exception as exc:
            logger.debug("[OSRM Matrix] Call failed: %s", exc)
        return None
