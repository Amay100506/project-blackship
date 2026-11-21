"""API Router for Open-Source Mobility Engines (OSRM, Valhalla, GraphHopper, MOTIS)."""

from __future__ import annotations

from typing import List, Optional

from fastapi import APIRouter, Query
from pydantic import BaseModel

from app.core.open_source_mobility.orchestrator import mobility_orchestrator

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
