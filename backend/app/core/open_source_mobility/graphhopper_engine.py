"""GraphHopper Open-Source Routing Engine Integration.
GitHub: https://github.com/graphhopper/graphhopper

Fast, memory-efficient Java routing engine for OpenStreetMap road networks.
Provides vehicle-specific routing profiles, custom models, and matrix computations.
"""

from __future__ import annotations

import logging
from typing import Any, Dict, List, Optional, Tuple

import httpx

from app.core.config import settings

logger = logging.getLogger(__name__)


class GraphHopperEngine:
    """Client for GraphHopper routing services."""

    name = "graphhopper"
    display_name = "GraphHopper (Fast Java Open-Source Routing)"
    github_url = "https://github.com/graphhopper/graphhopper"

    @classmethod
    def get_base_url(cls) -> str:
        return settings.GRAPHHOPPER_BASE_URL.rstrip("/")

    @classmethod
    def _map_vehicle(cls, vehicle_category: str) -> str:
        cat = vehicle_category.lower()
        if cat in ("bike", "scooter", "moto"):
            return "bike"
        elif cat in ("walk", "foot"):
            return "foot"
        return "car"

    @classmethod
    async def get_route(
        cls,
        origin_lat: float,
        origin_lng: float,
        dest_lat: float,
        dest_lng: float,
        vehicle: str = "car",
    ) -> Optional[Dict[str, Any]]:
        """Fetch vehicle-profile routing via GraphHopper."""
        url = f"{cls.get_base_url()}/route"
        params: Dict[str, Any] = {
            "point": [f"{origin_lat},{origin_lng}", f"{dest_lat},{dest_lng}"],
            "vehicle": cls._map_vehicle(vehicle),
            "points_encoded": "true",
            "instructions": "true",
            "calc_points": "true",
        }
        if settings.GRAPHHOPPER_API_KEY:
            params["key"] = settings.GRAPHHOPPER_API_KEY

        headers = {"User-Agent": "MyWhiteShip-GraphHopper-Client/1.0"}

        try:
            async with httpx.AsyncClient(timeout=4.5) as client:
                res = await client.get(url, params=params, headers=headers)
                if res.status_code == 200:
                    data = res.json()
                    paths = data.get("paths", [])
                    if paths:
                        path = paths[0]
                        dist_km = path.get("distance", 0.0) / 1000.0
                        time_ms = path.get("time", 0.0)

                        return {
                            "engine": cls.name,
                            "display_name": cls.display_name,
                            "distance_km": round(dist_km, 2),
                            "duration_minutes": round(time_ms / 60000.0, 1),
                            "overview_polyline": path.get("points", ""),
                            "vehicle": vehicle,
                            "summary": "GraphHopper Optimized Route",
                            "confidence": 1.0,
                        }
        except Exception as exc:
            logger.debug("[GraphHopper] Route call failed: %s", exc)
        return None
