"""Google Maps API client and fallback routing generator."""

from __future__ import annotations

import logging
from typing import Any, Dict, List, Optional, Tuple

import httpx

from app.core.config import settings
from app.utils.geo import encode_polyline, haversine

logger = logging.getLogger(__name__)


async def get_route_directions(
    origin_lat: float,
    origin_lng: float,
    dest_lat: float,
    dest_lng: float,
    mode: str = "driving",
) -> Dict[str, Any]:
    """Fetch routing directions between origin and destination from Google Directions API.
    
    If no API key is provided or the network call fails, falls back to generating a realistic
    interpolated line and estimated travel time.
    """
    if settings.GOOGLE_MAPS_API_KEY and settings.GOOGLE_MAPS_API_KEY != "your_google_maps_api_key":
        url = "https://maps.googleapis.com/maps/api/directions/json"
        params = {
            "origin": f"{origin_lat},{origin_lng}",
            "destination": f"{dest_lat},{dest_lng}",
            "mode": mode,
            "key": settings.GOOGLE_MAPS_API_KEY,
        }
        try:
            async with httpx.AsyncClient(timeout=8.0) as client:
                response = await client.get(url, params=params)
                if response.status_code == 200:
                    data = response.json()
                    if data.get("routes"):
                        route = data["routes"][0]
                        leg = route["legs"][0]
                        distance_km = leg["distance"]["value"] / 1000.0
                        duration_min = leg["duration"]["value"] / 60.0
                        polyline = route["overview_polyline"]["points"]
                        return {
                            "distance_km": round(distance_km, 2),
                            "duration_min": round(duration_min, 1),
                            "overview_polyline": polyline,
                            "summary": route.get("summary", ""),
                        }
        except Exception as exc:
            logger.warning("Google Maps Directions API call failed (%s); using fallback generator", exc)

    # Fallback: Great circle interpolation with 1.25 winding factor for urban roads
    direct_km = haversine(origin_lat, origin_lng, dest_lat, dest_lng)
    estimated_distance_km = round(direct_km * 1.25, 2)
    # Average speed in Pune: 24 km/h -> 2.5 min per km
    estimated_duration_min = round(estimated_distance_km * 2.5, 1)

    # Generate 10 intermediate points
    points: List[Tuple[float, float]] = []
    num_steps = 10
    for i in range(num_steps + 1):
        ratio = i / float(num_steps)
        lat = origin_lat + (dest_lat - origin_lat) * ratio
        lng = origin_lng + (dest_lng - origin_lng) * ratio
        points.append((lat, lng))

    fallback_polyline = encode_polyline(points)

    return {
        "distance_km": estimated_distance_km,
        "duration_min": estimated_duration_min,
        "overview_polyline": fallback_polyline,
        "summary": "Direct urban corridor route",
    }


async def get_route_geometry(
    origin: Tuple[float, float],
    destination: Tuple[float, float],
) -> Dict[str, Any]:
    """Fetch routing geometry for journey creation.

    Returns dict with keys: linestring_wkt, distance_km, duration_min.
    """
    res = await get_route_directions(origin[0], origin[1], destination[0], destination[1])
    wkt = f"LINESTRING({origin[1]} {origin[0]}, {destination[1]} {destination[0]})"
    return {
        "linestring_wkt": wkt,
        "distance_km": res["distance_km"],
        "duration_min": res["duration_min"],
    }
