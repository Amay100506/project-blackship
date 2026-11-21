"""Ola Maps Enterprise Integration Service.

Full integration with Ola Maps API suite (api.olamaps.io):
- Routing & Directions API with turn-by-turn guidance
- Distance Matrix API
- Places Autocomplete & POI discovery
- Forward and Reverse Geocoding
- OAuth 2.0 authentication token management
"""

from __future__ import annotations

import logging
import time
import uuid
from typing import Any, Dict, List, Optional, Tuple

import httpx
from app.core.config import settings

logger = logging.getLogger(__name__)


class OlaMapsService:
    """Async client for Ola Maps Enterprise APIs."""

    def __init__(self):
        self.api_key = settings.OLA_MAPS_API_KEY
        self.client_id = settings.OLA_MAPS_CLIENT_ID
        self.client_secret = settings.OLA_MAPS_CLIENT_SECRET
        self.base_url = settings.OLA_MAPS_BASE_URL.rstrip("/")
        self._access_token: Optional[str] = None
        self._token_expires_at: float = 0.0

    def _get_headers(self) -> Dict[str, str]:
        return {
            "X-Request-Id": str(uuid.uuid4()),
            "Content-Type": "application/json",
            "User-Agent": "MyWhiteShip-Mobility/1.0",
        }

    async def get_access_token(self) -> Optional[str]:
        """Obtain or return cached OAuth 2.0 token using client credentials."""
        now = time.time()
        if self._access_token and now < (self._token_expires_at - 120):
            return self._access_token

        if not self.client_id or not self.client_secret:
            return None

        url = f"{self.base_url}/auth/v1/token"
        payload = {
            "client_id": self.client_id,
            "client_secret": self.client_secret,
            "grant_type": "client_credentials",
        }

        try:
            async with httpx.AsyncClient(timeout=8.0) as client:
                res = await client.post(
                    url,
                    data=payload,
                    headers={"Content-Type": "application/x-www-form-urlencoded"},
                )
                if res.status_code == 200:
                    data = res.json()
                    self._access_token = data.get("access_token")
                    # Default token lifespan ~1 day if not specified
                    self._token_expires_at = now + 86400
                    logger.info("Successfully refreshed Ola Maps OAuth 2.0 access token")
                    return self._access_token
                else:
                    logger.warning(
                        "Ola Maps token refresh failed with status %d: %s",
                        res.status_code,
                        res.text,
                    )
        except Exception as exc:
            logger.error("Exception requesting Ola Maps OAuth token: %s", exc)

        return None

    async def get_directions(
        self,
        origin_lat: float,
        origin_lng: float,
        dest_lat: float,
        dest_lng: float,
        mode: str = "driving",
    ) -> Optional[Dict[str, Any]]:
        """Calculate road route via Ola Maps Directions API."""
        url = (
            f"{self.base_url}/routing/v1/directions"
            f"?origin={origin_lat},{origin_lng}"
            f"&destination={dest_lat},{dest_lng}"
            f"&mode={mode}"
            f"&api_key={self.api_key}"
        )

        try:
            async with httpx.AsyncClient(timeout=8.0) as client:
                res = await client.post(url, headers=self._get_headers())
                if res.status_code == 200:
                    data = res.json()
                    routes = data.get("routes", [])
                    if routes:
                        primary_route = routes[0]
                        legs = primary_route.get("legs", [{}])
                        leg = legs[0] if legs else {}

                        distance_m = leg.get("distance", 0)
                        duration_s = leg.get("duration", 0)
                        polyline = primary_route.get("overview_polyline", "")

                        steps_raw = leg.get("steps", [])
                        maneuvers = []
                        for s in steps_raw:
                            if isinstance(s, dict):
                                maneuvers.append({
                                    "instruction": s.get("instructions", ""),
                                    "distance_m": s.get("distance", 0),
                                    "duration_s": s.get("duration", 0),
                                    "maneuver": s.get("maneuver", ""),
                                })

                        return {
                            "engine": "ola_maps",
                            "display_name": "Ola Maps Live India Routing",
                            "distance_km": round(distance_m / 1000.0, 2),
                            "distance_meters": distance_m,
                            "duration_minutes": round(duration_s / 60.0, 1),
                            "duration_seconds": duration_s,
                            "overview_polyline": polyline,
                            "polyline": polyline,
                            "maneuvers": maneuvers,
                            "copyrights": primary_route.get("copyrights", "OLA Map data"),
                            "status": "success",
                        }
        except Exception as exc:
            logger.warning("Ola Maps Directions call failed: %s", exc)

        return None

    async def get_distance_matrix(
        self,
        origins: List[Tuple[float, float]],
        destinations: List[Tuple[float, float]],
        mode: str = "driving",
    ) -> Optional[Dict[str, Any]]:
        """Calculate distances and travel times between origins and destinations."""
        origins_str = "|".join(f"{lat},{lng}" for lat, lng in origins)
        dest_str = "|".join(f"{lat},{lng}" for lat, lng in destinations)

        url = (
            f"{self.base_url}/routing/v1/distanceMatrix"
            f"?origins={origins_str}"
            f"&destinations={dest_str}"
            f"&mode={mode}"
            f"&api_key={self.api_key}"
        )

        try:
            async with httpx.AsyncClient(timeout=8.0) as client:
                res = await client.get(url, headers=self._get_headers())
                if res.status_code == 200:
                    return res.json()
        except Exception as exc:
            logger.warning("Ola Maps Distance Matrix failed: %s", exc)

        return None

    async def autocomplete(
        self,
        query: str,
        location_lat: Optional[float] = None,
        location_lng: Optional[float] = None,
    ) -> List[Dict[str, Any]]:
        """Search Indian places, landmarks, and addresses with predictive suggestions."""
        if not query or len(query.strip()) < 2:
            return []

        url = f"{self.base_url}/places/v1/autocomplete?input={httpx.URL(query).raw_path.decode()}&api_key={self.api_key}"
        if location_lat is not None and location_lng is not None:
            url += f"&location={location_lat},{location_lng}"

        try:
            async with httpx.AsyncClient(timeout=6.0) as client:
                res = await client.get(url, headers=self._get_headers())
                if res.status_code == 200:
                    data = res.json()
                    predictions = data.get("predictions", [])
                    results = []
                    for p in predictions:
                        structured = p.get("structured_formatting", {})
                        geom = p.get("geometry", {}).get("location", {})
                        results.append({
                            "place_id": p.get("place_id", ""),
                            "description": p.get("description", ""),
                            "main_text": structured.get("main_text", p.get("description", "")),
                            "secondary_text": structured.get("secondary_text", ""),
                            "latitude": geom.get("lat"),
                            "longitude": geom.get("lng"),
                            "types": p.get("types", []),
                        })
                    return results
        except Exception as exc:
            logger.warning("Ola Maps Autocomplete failed: %s", exc)

        return []

    async def reverse_geocode(self, lat: float, lng: float) -> Optional[Dict[str, Any]]:
        """Convert GPS coordinates to exact Indian street address."""
        url = f"{self.base_url}/places/v1/reverse-geocode?latlng={lat},{lng}&api_key={self.api_key}"

        try:
            async with httpx.AsyncClient(timeout=6.0) as client:
                res = await client.get(url, headers=self._get_headers())
                if res.status_code == 200:
                    data = res.json()
                    results = data.get("results", [])
                    if results:
                        first = results[0]
                        return {
                            "formatted_address": first.get("formatted_address", ""),
                            "name": first.get("name", ""),
                            "place_id": first.get("place_id", ""),
                            "types": first.get("types", []),
                            "latitude": lat,
                            "longitude": lng,
                        }
        except Exception as exc:
            logger.warning("Ola Maps Reverse Geocode failed: %s", exc)

        return None

    async def geocode(self, address: str) -> Optional[Dict[str, Any]]:
        """Convert address or POI name to coordinates."""
        url = f"{self.base_url}/places/v1/geocode?address={address}&api_key={self.api_key}"

        try:
            async with httpx.AsyncClient(timeout=6.0) as client:
                res = await client.get(url, headers=self._get_headers())
                if res.status_code == 200:
                    data = res.json()
                    geocoding_results = data.get("geocodingResults", []) or data.get("results", [])
                    if geocoding_results:
                        first = geocoding_results[0]
                        loc = first.get("geometry", {}).get("location", {})
                        return {
                            "formatted_address": first.get("formatted_address", address),
                            "latitude": loc.get("lat"),
                            "longitude": loc.get("lng"),
                            "place_id": first.get("place_id", ""),
                        }
        except Exception as exc:
            logger.warning("Ola Maps Geocode failed: %s", exc)

        return None


# Singleton instance
ola_maps_service = OlaMapsService()
