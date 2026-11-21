"""API Router for Open-Source Mobility Engines (OSRM, Valhalla, GraphHopper, MOTIS)."""

from __future__ import annotations

from typing import List, Optional

from fastapi import APIRouter, Query
from pydantic import BaseModel

from app.core.config import settings
from app.core.open_source_mobility.orchestrator import mobility_orchestrator
from app.services.ola_maps_service import ola_maps_service

router = APIRouter(prefix="/mobility", tags=["open-source-mobility"])


class RouteRequest(BaseModel):
    origin_lat: float
    origin_lng: float
    dest_lat: float
    dest_lng: float
    vehicle_category: Optional[str] = "cab"


class IntermodalRequest(BaseModel):
    origin_lat: float
    origin_lng: float
    dest_lat: float
    dest_lng: float
    city: Optional[str] = "Pune"


class IsochroneRequest(BaseModel):
    lat: float
    lng: float
    time_minutes: Optional[List[int]] = [5, 10, 15]
    vehicle: Optional[str] = "auto"


@router.get(
    "/engines",
    summary="List active open-source routing & mobility engines",
)
async def list_open_source_engines():
    """Returns connectivity, GitHub repositories, and capabilities of OSRM, Valhalla, GraphHopper, and MOTIS."""
    return {
        "status": "success",
        "engines": mobility_orchestrator.get_engines_status(),
        "attribution": "100% powered by OpenStreetMap and Open-Source Geospatial Software",
    }


@router.post(
    "/route",
    summary="Fetch route via open-source chain (OSRM -> Valhalla -> GraphHopper)",
)
async def get_open_source_route(payload: RouteRequest):
    """Computes road distance, duration, and geometry using the open-source engine chain."""
    return await mobility_orchestrator.get_route(
        origin_lat=payload.origin_lat,
        origin_lng=payload.origin_lng,
        dest_lat=payload.dest_lat,
        dest_lng=payload.dest_lng,
        vehicle_category=payload.vehicle_category or "cab",
    )


@router.post(
    "/intermodal",
    summary="Compute intermodal commute: Shared First-Mile Pool + Metro Transit (MOTIS)",
)
async def get_intermodal_commute_route(payload: IntermodalRequest):
    """Plans multi-modal commutes combining My White Ship pooled rides with rapid transit."""
    return await mobility_orchestrator.get_intermodal_commute(
        origin_lat=payload.origin_lat,
        origin_lng=payload.origin_lng,
        dest_lat=payload.dest_lat,
        dest_lng=payload.dest_lng,
        city=payload.city or "Pune",
    )


@router.post(
    "/isochrone",
    summary="Generate reachability zone polygons (Valhalla)",
)
async def get_reachability_isochrones(payload: IsochroneRequest):
    """Computes 5, 10, 15-minute travel time catchment polygons around a location."""
    return await mobility_orchestrator.get_reachability_isochrone(
        lat=payload.lat,
        lng=payload.lng,
        time_minutes=payload.time_minutes or [5, 10, 15],
        vehicle=payload.vehicle or "auto",
    )


@router.get(
    "/places/autocomplete",
    summary="Search Indian places, landmarks, and addresses (Ola Maps)",
)
async def autocomplete_places(
    input: str = Query(..., min_length=2, description="Place or address query text"),
    lat: Optional[float] = Query(None, description="Optional latitude for bias"),
    lng: Optional[float] = Query(None, description="Optional longitude for bias"),
):
    """Predictive search using Ola Maps India Places engine."""
    results = await ola_maps_service.autocomplete(query=input, location_lat=lat, location_lng=lng)
    return {
        "status": "success",
        "provider": "ola_maps",
        "count": len(results),
        "results": results,
    }


@router.get(
    "/places/reverse-geocode",
    summary="Reverse geocode GPS coordinates to Indian street address (Ola Maps)",
)
async def reverse_geocode_place(
    lat: float = Query(..., description="Latitude"),
    lng: float = Query(..., description="Longitude"),
):
    """Translates GPS coordinates to Indian street name, locality, and pincode."""
    result = await ola_maps_service.reverse_geocode(lat=lat, lng=lng)
    if result:
        return {"status": "success", "provider": "ola_maps", "data": result}
    return {"status": "error", "message": "Location could not be geocoded"}


@router.get(
    "/places/geocode",
    summary="Forward geocode address to coordinates (Ola Maps)",
)
async def geocode_place(
    address: str = Query(..., min_length=2, description="Address or landmark"),
):
    """Translates landmark or street address to latitude and longitude."""
    result = await ola_maps_service.geocode(address=address)
    if result:
        return {"status": "success", "provider": "ola_maps", "data": result}
    return {"status": "error", "message": "Address could not be geocoded"}


@router.get(
    "/ola-maps/config",
    summary="Get Ola Maps client rendering configuration",
)
async def get_ola_maps_client_config():
    """Returns vector style endpoints and configuration for Ola Maps Web/Mobile rendering."""
    return {
        "enabled": bool(settings.OLA_MAPS_API_KEY),
        "api_key": settings.OLA_MAPS_API_KEY,
        "style_light": f"{settings.OLA_MAPS_BASE_URL}/tiles/vector/v1/styles/default-light-standard/style.json?api_key={settings.OLA_MAPS_API_KEY}",
        "style_dark": f"{settings.OLA_MAPS_BASE_URL}/tiles/vector/v1/styles/default-dark-standard/style.json?api_key={settings.OLA_MAPS_API_KEY}",
        "tiles_vector": f"{settings.OLA_MAPS_BASE_URL}/tiles/vector/v1/data/planet.json",
        "provider": "Ola Krutrim Maps",
    }

