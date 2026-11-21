"""Open-source geospatial routing & geocoding via OSRM (Open Source Routing Machine) and OpenStreetMap (OSM).

Provides:
1. OSRM turn-by-turn road routing, distances, durations, and overview polyline.
2. OpenStreetMap / Nominatim geocoding and reverse geocoding.
3. Zero-dependency high-fidelity urban corridor interpolation fallback.
4. Optional Google Maps API support if explicitly configured.
"""

from __future__ import annotations

import logging
from typing import Any, Dict, List, Optional, Tuple

import httpx

from app.core.config import settings
from app.utils.geo import encode_polyline, haversine

logger = logging.getLogger(__name__)


async def get_osrm_directions(
    origin_lat: float,
    origin_lng: float,
    dest_lat: float,
    dest_lng: float,
    mode: str = "driving",
) -> Optional[Dict[str, Any]]:
    """Fetch real turn-by-turn road network routing from Open-Source Routing Machine (OSRM)."""
    base_url = settings.OSRM_BASE_URL.rstrip("/")
    url = f"{base_url}/route/v1/{mode}/{origin_lng},{origin_lat};{dest_lng},{dest_lat}"
    params = {
        "overview": "full",
        "geometries": "polyline",
        "steps": "true",
    }
    headers = {"User-Agent": "BlackShip-OpenSource-Mobility/1.0"}

    try:
        async with httpx.AsyncClient(timeout=6.0) as client:
            response = await client.get(url, params=params, headers=headers)
            if response.status_code == 200:
                data = response.json()
                if data.get("code") == "Ok" and data.get("routes"):
                    route = data["routes"][0]
                    dist_km = route["distance"] / 1000.0
                    duration_min = route["duration"] / 60.0
                    polyline = route.get("geometry", "")

                    # Extract primary road names from OSM steps
                    legs = route.get("legs", [])
                    road_names = []
                    if legs:
                        for step in legs[0].get("steps", []):
                            name = step.get("name")
                            if name and name not in road_names:
                                road_names.append(name)
                    summary = " via " + ", ".join(road_names[:2]) if road_names else "OSM Highway corridor"

                    return {
                        "distance_km": round(dist_km, 2),
                        "duration_min": round(duration_min, 1),
                        "overview_polyline": polyline,
                        "summary": summary,
                        "source": "osrm",
                    }
    except Exception as exc:
        logger.debug("OSRM routing call unavailable (%s); attempting fallback", exc)
    return None


async def geocode_address_osm(query: str) -> Optional[Dict[str, Any]]:
    """Open-Source geocoding via OpenStreetMap / Nominatim."""
    base_url = settings.NOMINATIM_BASE_URL.rstrip("/")
    url = f"{base_url}/search"
    params = {
        "q": query,
        "format": "json",
        "limit": 1,
        "addressdetails": 1,
    }
    headers = {"User-Agent": "BlackShip-OpenSource-Mobility/1.0"}

    try:
        async with httpx.AsyncClient(timeout=5.0) as client:
            resp = await client.get(url, params=params, headers=headers)
            if resp.status_code == 200:
                results = resp.json()
                if results:
                    top = results[0]
                    return {
                        "lat": float(top["lat"]),
                        "lng": float(top["lon"]),
                        "display_name": top.get("display_name", query),
                    }
    except Exception as exc:
        logger.debug("Nominatim geocode failed: %s", exc)
    return None


async def reverse_geocode_osm(lat: float, lng: float) -> Optional[str]:
    """Open-Source reverse geocoding via OpenStreetMap / Nominatim."""
    base_url = settings.NOMINATIM_BASE_URL.rstrip("/")
    url = f"{base_url}/reverse"
    params = {
        "lat": lat,
        "lon": lng,
        "format": "json",
    }
    headers = {"User-Agent": "BlackShip-OpenSource-Mobility/1.0"}

    try:
        async with httpx.AsyncClient(timeout=5.0) as client:
            resp = await client.get(url, params=params, headers=headers)
            if resp.status_code == 200:
                data = resp.json()
                return data.get("display_name")
    except Exception as exc:
        logger.debug("Nominatim reverse geocode failed: %s", exc)
    return None


async def get_route_directions(
    origin_lat: float,
    origin_lng: float,
    dest_lat: float,
    dest_lng: float,
    mode: str = "driving",
) -> Dict[str, Any]:
    """Fetch routing directions using 100% open-source OSRM by default, with graceful fallbacks."""
    # 1. Primary: Open Source Routing Machine (OSRM)
    if settings.ROUTING_ENGINE in ("osrm", "default", "open_source"):
        osrm_res = await get_osrm_directions(origin_lat, origin_lng, dest_lat, dest_lng, mode)
        if osrm_res:
            return osrm_res

    # 2. Secondary: Google Maps API (only if explicitly enabled and key provided)
    if settings.GOOGLE_MAPS_API_KEY and settings.GOOGLE_MAPS_API_KEY != "your_google_maps_api_key":
        url = "https://maps.googleapis.com/maps/api/directions/json"
        params = {
            "origin": f"{origin_lat},{origin_lng}",
            "destination": f"{dest_lat},{dest_lng}",
            "mode": mode,
            "key": settings.GOOGLE_MAPS_API_KEY,
        }
        try:
            async with httpx.AsyncClient(timeout=6.0) as client:
                response = await client.get(url, params=params)
                if response.status_code == 200:
                    data = response.json()
                    if data.get("routes"):
                        route = data["routes"][0]
                        leg = route["legs"][0]
                        return {
                            "distance_km": round(leg["distance"]["value"] / 1000.0, 2),
                            "duration_min": round(leg["duration"]["value"] / 60.0, 1),
                            "overview_polyline": route["overview_polyline"]["points"],
                            "summary": route.get("summary", ""),
                            "source": "google_maps",
                        }
        except Exception as exc:
            logger.debug("Google Maps fallback call failed: %s", exc)

    # 3. Autonomous offline fallback: Great circle distance with 1.25 urban winding factor
    direct_km = haversine(origin_lat, origin_lng, dest_lat, dest_lng)
    estimated_distance_km = round(direct_km * 1.25, 2)
    # Average speed in Pune: 24 km/h -> 2.5 min per km
    estimated_duration_min = round(estimated_distance_km * 2.5, 1)

    points: List[Tuple[float, float]] = []
    num_steps = 10
    for i in range(num_steps + 1):
        ratio = i / float(num_steps)
        lat = origin_lat + (dest_lat - origin_lat) * ratio
        lng = origin_lng + (dest_lng - origin_lng) * ratio
        points.append((lat, lng))

    return {
        "distance_km": estimated_distance_km,
        "duration_min": estimated_duration_min,
        "overview_polyline": encode_polyline(points),
        "summary": "Direct urban corridor route (Autonomous Offline Engine)",
        "source": "autonomous_fallback",
    }


async def get_route_geometry(
    origin: Tuple[float, float],
    destination: Tuple[float, float],
) -> Dict[str, Any]:
    """Fetch routing geometry for journey creation. Returns dict with linestring_wkt, distance_km, duration_min."""
    res = await get_route_directions(origin[0], origin[1], destination[0], destination[1])
    wkt = f"LINESTRING({origin[1]} {origin[0]}, {destination[1]} {destination[0]})"
    return {
        "linestring_wkt": wkt,
        "distance_km": res["distance_km"],
        "duration_min": res["duration_min"],
        "source": res.get("source", "open_source"),
    }
