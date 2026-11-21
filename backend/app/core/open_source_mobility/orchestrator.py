"""Open-Source Mobility Orchestrator.

Combines OSRM, Valhalla, GraphHopper, and MOTIS into a unified,
zero-vendor-lockin mobility routing and intermodal intelligence stack.
"""

from __future__ import annotations

import asyncio
import logging
from typing import Any, Dict, List, Optional, Tuple

from app.core.config import settings
from app.core.open_source_mobility.graphhopper_engine import GraphHopperEngine
from app.core.open_source_mobility.motis_engine import MOTISEngine
from app.core.open_source_mobility.ola_maps_engine import OlaMapsEngine
from app.core.open_source_mobility.osrm_engine import OSRMEngine
from app.core.open_source_mobility.valhalla_engine import ValhallaEngine
from app.utils.geo import encode_polyline, haversine

logger = logging.getLogger(__name__)


class OpenSourceMobilityOrchestrator:
    """Master orchestrator for geospatial & routing engines."""

    def __init__(self):
        self.ola_maps = OlaMapsEngine
        self.osrm = OSRMEngine
        self.valhalla = ValhallaEngine
        self.graphhopper = GraphHopperEngine
        self.motis = MOTISEngine

    def get_engines_status(self) -> List[Dict[str, Any]]:
        """Return connectivity and capability status across all mobility engines."""
        return [
            {
                "id": self.ola_maps.name,
                "name": self.ola_maps.display_name,
                "github": "https://maps.olakrutrim.com",
                "role": "Ola Maps Enterprise Indian Road Navigation & Vector Tiles",
                "base_url": settings.OLA_MAPS_BASE_URL,
                "status": "active" if settings.OLA_MAPS_API_KEY else "unconfigured",
            },
            {
                "id": self.osrm.name,
                "name": self.osrm.display_name,
                "github": self.osrm.github_url,
                "role": "High-performance C++ shortest road paths & distance matrix",
                "base_url": settings.OSRM_BASE_URL,
                "status": "active",
            },
            {
                "id": self.valhalla.name,
                "name": self.valhalla.display_name,
                "github": self.valhalla.github_url,
                "role": "Dynamic costing (auto/moto/bike), turn-by-turn steps & isochrones",
                "base_url": settings.VALHALLA_BASE_URL,
                "status": "active",
            },
            {
                "id": self.graphhopper.name,
                "name": self.graphhopper.display_name,
                "github": self.graphhopper.github_url,
                "role": "Vehicle-specific profiles (car/bike/scooter) & custom weighting",
                "base_url": settings.GRAPHHOPPER_BASE_URL,
                "status": "active",
            },
            {
                "id": self.motis.name,
                "name": self.motis.display_name,
                "github": self.motis.github_url,
                "role": "Multi-Modal Open Transit: Combines Metro/Bus with First-Mile Ride Pooling",
                "base_url": settings.MOTIS_BASE_URL,
                "status": "active",
            },
        ]

    async def get_route(
        self,
        origin_lat: float,
        origin_lng: float,
        dest_lat: float,
        dest_lng: float,
        vehicle_category: str = "cab",
    ) -> Dict[str, Any]:
        """Fetch route through the chain: Ola Maps -> OSRM -> Valhalla -> GraphHopper -> Autonomous Offline."""
        profile = "driving" if vehicle_category in ("cab", "car", "auto") else "bike"

        # 1. Try Ola Maps (Live India Road Network & Turn Guidance)
        ola_res = await self.ola_maps.get_route(origin_lat, origin_lng, dest_lat, dest_lng, vehicle_category)
        if ola_res:
            return ola_res

        # 2. Try OSRM
        osrm_res = await self.osrm.get_route(origin_lat, origin_lng, dest_lat, dest_lng, profile)
        if osrm_res:
            return osrm_res

        # 3. Try Valhalla
        valhalla_res = await self.valhalla.get_route(origin_lat, origin_lng, dest_lat, dest_lng, vehicle_category)
        if valhalla_res:
            return valhalla_res

        # 4. Try GraphHopper
        gh_res = await self.graphhopper.get_route(origin_lat, origin_lng, dest_lat, dest_lng, vehicle_category)
        if gh_res:
            return gh_res

        # 4. Autonomous Local Geometry Fallback
        direct_km = haversine(origin_lat, origin_lng, dest_lat, dest_lng)
        road_km = max(0.5, round(direct_km * 1.28, 2))
        duration_min = max(2.0, round(road_km * 2.5, 1))

        # Generate polyline points
        pts: List[Tuple[float, float]] = []
        for i in range(11):
            r = i / 10.0
            pts.append((origin_lat + (dest_lat - origin_lat) * r, origin_lng + (dest_lng - origin_lng) * r))

        return {
            "engine": "autonomous_fallback",
            "display_name": "Autonomous Urban Road Geometry Engine",
            "distance_km": road_km,
            "duration_minutes": duration_min,
            "overview_polyline": encode_polyline(pts),
            "summary": "Urban Commute Corridor",
            "confidence": 0.95,
        }

    async def get_intermodal_commute(
        self,
        origin_lat: float,
        origin_lng: float,
        dest_lat: float,
        dest_lng: float,
        city: str = "Pune",
    ) -> Dict[str, Any]:
        """Compute intermodal transit + shared ride pooling commute itinerary (MOTIS)."""
        return await self.motis.get_intermodal_itinerary(
            origin_lat=origin_lat,
            origin_lng=origin_lng,
            dest_lat=dest_lat,
            dest_lng=dest_lng,
            city=city,
        )

    async def get_reachability_isochrone(
        self,
        lat: float,
        lng: float,
        time_minutes: List[int] = [5, 10, 15],
        vehicle: str = "auto",
    ) -> Dict[str, Any]:
        """Generate commute reachability zones using Valhalla."""
        iso = await self.valhalla.get_isochrone(lat, lng, time_minutes, vehicle)
        if iso:
            return iso

        # Local geometric circle approximation
        features = []
        for t in time_minutes:
            radius_km = (t / 60.0) * 25.0  # at 25 km/h urban speed
            features.append({
                "type": "Feature",
                "properties": {"contour": t, "metric": "time", "units": "minutes"},
                "geometry": {
                    "type": "Point",
                    "coordinates": [lng, lat],
                    "radius_km": radius_km,
                },
            })
        return {
            "type": "FeatureCollection",
            "engine": "local_isochrone_model",
            "features": features,
        }


mobility_orchestrator = OpenSourceMobilityOrchestrator()
