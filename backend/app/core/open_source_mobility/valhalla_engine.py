"""Valhalla Open-Source Routing Engine Integration.
GitHub: https://github.com/valhalla/valhalla

Provides dynamic costing (auto, bicycle, motorcycle, pedestrian),
turn-by-turn navigation, map matching (Meili), and isochrone polygons.
"""

from __future__ import annotations

import logging
from typing import Any, Dict, List, Optional, Tuple

import httpx

from app.core.config import settings

logger = logging.getLogger(__name__)


class ValhallaEngine:
    """Client for Valhalla multi-modal routing services."""

    name = "valhalla"
    display_name = "Valhalla (Multi-Modal & Dynamic Costing Engine)"
    github_url = "https://github.com/valhalla/valhalla"

    @classmethod
    def get_base_url(cls) -> str:
        return settings.VALHALLA_BASE_URL.rstrip("/")

    @classmethod
    def _map_costing(cls, vehicle_category: str) -> str:
        cat = vehicle_category.lower()
        if cat in ("bike", "scooter", "moto"):
            return "motorcycle"
        elif cat in ("bicycle", "cycle"):
            return "bicycle"
        elif cat in ("walk", "pedestrian"):
            return "pedestrian"
        return "auto"

    @classmethod
    async def get_route(
        cls,
        origin_lat: float,
        origin_lng: float,
        dest_lat: float,
        dest_lng: float,
        costing: str = "auto",
    ) -> Optional[Dict[str, Any]]:
        """Fetch turn-by-turn route with dynamic costing via Valhalla."""
        url = f"{cls.get_base_url()}/route"
        payload = {
            "locations": [
                {"lat": origin_lat, "lon": origin_lng, "type": "break"},
                {"lat": dest_lat, "lon": dest_lng, "type": "break"},
            ],
            "costing": cls._map_costing(costing),
            "directions_options": {
                "units": "kilometers",
                "narrative": True,
            },
        }
        headers = {"User-Agent": "MyWhiteShip-Valhalla-Client/1.0"}

        try:
            async with httpx.AsyncClient(timeout=4.5) as client:
                res = await client.post(url, json=payload, headers=headers)
                if res.status_code == 200:
                    data = res.json()
                    trip = data.get("trip", {})
                    summary = trip.get("summary", {})
                    dist_km = summary.get("length", 0.0)
                    duration_sec = summary.get("time", 0.0)

                    legs = trip.get("legs", [])
                    polyline = legs[0].get("shape", "") if legs else ""

                    return {
                        "engine": cls.name,
                        "display_name": cls.display_name,
                        "distance_km": round(dist_km, 2),
                        "duration_minutes": round(duration_sec / 60.0, 1),
                        "overview_polyline": polyline,
                        "costing": costing,
                        "summary": "Valhalla Dynamic Costing Route",
                        "confidence": 1.0,
                    }
        except Exception as exc:
            logger.debug("[Valhalla] Route call failed: %s", exc)
        return None

    @classmethod
    async def get_isochrone(
        cls,
        lat: float,
        lng: float,
        time_minutes: List[int] = [5, 10, 15],
        costing: str = "auto",
    ) -> Optional[Dict[str, Any]]:
        """Generate reachable isochrone contours around a commuter hub."""
        url = f"{cls.get_base_url()}/isochrone"
        contours = [{"time": t, "color": "5426c9"} for t in time_minutes]
        payload = {
            "locations": [{"lat": lat, "lon": lng}],
            "costing": cls._map_costing(costing),
            "contours": contours,
            "polygons": True,
        }
        headers = {"User-Agent": "MyWhiteShip-Valhalla-Client/1.0"}

        try:
            async with httpx.AsyncClient(timeout=5.0) as client:
                res = await client.post(url, json=payload, headers=headers)
                if res.status_code == 200:
                    return res.json()
        except Exception as exc:
            logger.debug("[Valhalla Isochrone] Call failed: %s", exc)
        return None
