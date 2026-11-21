"""Smart Corridor Hubs & Virtual Stops API router (Module: Corridor Navigation & Coordination).

Provides curated, high-safety, low-detour meeting points along major urban corridors.
Eliminates residential dead-end detour friction and speeds up pickup coordination.
"""

from __future__ import annotations

import math
from typing import Any, Dict, List, Optional
from fastapi import APIRouter, Query
from pydantic import BaseModel

from app.utils.geo import haversine

router = APIRouter(prefix="/corridors", tags=["corridors"])


class CorridorHubItem(BaseModel):
    id: str
    name: str
    corridor: str
    corridor_display: str
    lat: float
    lng: float
    landmark: str
    address: str
    safety_features: List[str]
    popular_for: List[str]
    distance_km: Optional[float] = None


PUNE_CORRIDOR_HUBS: List[Dict[str, Any]] = [
    {
        "id": "wakad_flyover",
        "name": "Wakad Flyover Hub (Datta Mandir Chowk)",
        "corridor": "wakad_hinjewadi",
        "corridor_display": "Wakad ↔ Hinjewadi Tech Park",
        "lat": 18.5987,
        "lng": 73.7684,
        "landmark": "Near Datta Mandir Bus Stop / Underpass",
        "address": "Wakad-Hinjewadi Link Rd, Pune 411057",
        "safety_features": ["24x7 Streetlighting", "CCTV Surveillance", "Traffic Police Booth", "Covered Waiting Shelter"],
        "popular_for": ["Morning Hinjewadi Pickup", "Evening Return Drop"],
    },
    {
        "id": "bhumkar_chowk",
        "name": "Bhumkar Chowk Gateway Hub",
        "corridor": "wakad_hinjewadi",
        "corridor_display": "Wakad ↔ Hinjewadi Tech Park",
        "lat": 18.5995,
        "lng": 73.7540,
        "landmark": "Near Service Road Junction",
        "address": "Bhumkar Chowk, Mumbai-Bangalore Highway, Pune 411057",
        "safety_features": ["High Footfall", "Streetlighting", "Auto Stand Proximity"],
        "popular_for": ["Highway Commute Junction", "Morning Pickup"],
    },
    {
        "id": "hinjewadi_shivaji_chowk",
        "name": "Hinjewadi Shivaji Chowk Hub",
        "corridor": "wakad_hinjewadi",
        "corridor_display": "Wakad ↔ Hinjewadi Tech Park",
        "lat": 18.5950,
        "lng": 73.7402,
        "landmark": "Phase 1 Entry Arch",
        "address": "Hinjewadi Main Road, Phase 1, Pune 411057",
        "safety_features": ["24x7 Police Checkpoint", "CCTV Covered", "Transit Node"],
        "popular_for": ["Phase 1 Corporate Dropoff", "Evening Carpool Gathering"],
    },
    {
        "id": "wipro_circle_phase2",
        "name": "Wipro Circle Phase 2 Hub",
        "corridor": "wakad_hinjewadi",
        "corridor_display": "Wakad ↔ Hinjewadi Tech Park",
        "lat": 18.5880,
        "lng": 73.7275,
        "landmark": "Opposite Wipro Gate 2",
        "address": "MIDC Road, Hinjewadi Phase 2, Pune 411057",
        "safety_features": ["Corporate Security Patrols", "Well-lit Arterial Road"],
        "popular_for": ["Phase 2 Tech Park Commuters", "Infosys & Wipro Pickup"],
    },
    {
        "id": "megapolis_phase3",
        "name": "Megapolis Circle Phase 3 Hub",
        "corridor": "wakad_hinjewadi",
        "corridor_display": "Wakad ↔ Hinjewadi Tech Park",
        "lat": 28.5770 if False else 18.5770,
        "lng": 73.7030,
        "landmark": "Megapolis Township Gate / Cognizant Gate",
        "address": "Phase 3 Road, Hinjewadi, Pune 411057",
        "safety_features": ["Township Guarding", "Safe Night Drop Zone"],
        "popular_for": ["Phase 3 Evening Departures", "TCS & Cognizant Shifts"],
    },
    {
        "id": "dange_chowk",
        "name": "Dange Chowk Multimodal Hub",
        "corridor": "wakad_hinjewadi",
        "corridor_display": "Wakad ↔ Hinjewadi Tech Park",
        "lat": 18.6120,
        "lng": 73.7780,
        "landmark": "Dange Chowk Flyover Junction",
        "address": "Thergaon-Wakad Road, Pimpri-Chinchwad 411033",
        "safety_features": ["High Traffic", "Police Beat", "Well Lit"],
        "popular_for": ["PCMC Commuters to Hinjewadi"],
    },
    {
        "id": "baner_pan_card_club",
        "name": "Baner Pan Card Club Hub",
        "corridor": "baner_hinjewadi",
        "corridor_display": "Baner ↔ Hinjewadi Tech Park",
        "lat": 18.5585,
        "lng": 73.7865,
        "landmark": "Near Pan Card Club Road Junction",
        "address": "Baner Main Road, Pune 411045",
        "safety_features": ["Commercial Area", "CCTV", "Well Lit"],
        "popular_for": ["Baner Commuters to Phase 1-3"],
    },
    {
        "id": "balewadi_high_street",
        "name": "Balewadi High Street Commercial Hub",
        "corridor": "baner_hinjewadi",
        "corridor_display": "Baner ↔ Hinjewadi Tech Park",
        "lat": 18.5710,
        "lng": 73.7750,
        "landmark": "Cummins India Gate / High Street Junction",
        "address": "Balewadi High St, Pune 411045",
        "safety_features": ["Corporate Security", "Night Active Zone", "CCTV"],
        "popular_for": ["Cummins & Tech Professionals"],
    },
    {
        "id": "viman_nagar_phoenix",
        "name": "Viman Nagar Phoenix Mall Hub",
        "corridor": "viman_kharadi",
        "corridor_display": "Viman Nagar ↔ Kharadi IT SEZ",
        "lat": 18.5620,
        "lng": 73.9168,
        "landmark": "Opposite Phoenix Market City VIP Gate",
        "address": "Ahmednagar Highway, Viman Nagar, Pune 411014",
        "safety_features": ["Highway Patrol", "Mall Security", "Extensive CCTV"],
        "popular_for": ["East Pune Commuters to Kharadi"],
    },
    {
        "id": "kharadi_eon_it_park",
        "name": "Kharadi EON IT Park Hub",
        "corridor": "viman_kharadi",
        "corridor_display": "Viman Nagar ↔ Kharadi IT SEZ",
        "lat": 18.5515,
        "lng": 73.9510,
        "landmark": "EON Free Zone Gate 1 / World Trade Center",
        "address": "EON Free Zone, Kharadi, Pune 411014",
        "safety_features": ["Tech Park Security", "24x7 Guarded Booth", "Waiting Lounge"],
        "popular_for": ["Barclays, Credit Suisse, BNY Mellon Commuters"],
    },
]


@router.get("/hubs", response_model=List[CorridorHubItem])
async def list_corridor_hubs(
    corridor: Optional[str] = Query(None, description="Optional corridor filter: wakad_hinjewadi, baner_hinjewadi, viman_kharadi"),
    near_lat: Optional[float] = Query(None, ge=-90, le=90, description="Sort by proximity to latitude"),
    near_lng: Optional[float] = Query(None, ge=-180, le=180, description="Sort by proximity to longitude"),
    radius_km: float = Query(25.0, ge=0.5, le=50.0, description="Search radius in km"),
):
    """Retrieve curated smart corridor pickup hubs and virtual meeting points."""
    results: List[Dict[str, Any]] = []

    for hub in PUNE_CORRIDOR_HUBS:
        if corridor and hub["corridor"] != corridor:
            continue

        dist: Optional[float] = None
        if near_lat is not None and near_lng is not None:
            dist = round(haversine(near_lat, near_lng, hub["lat"], hub["lng"]), 2)
            if dist > radius_km:
                continue

        hub_copy = dict(hub)
        hub_copy["distance_km"] = dist
        results.append(hub_copy)

    if near_lat is not None and near_lng is not None:
        results.sort(key=lambda h: h["distance_km"] if h["distance_km"] is not None else 999.0)

    return results


@router.get("/corridors-overview")
async def get_corridors_overview():
    """Summary metrics of major active commuting corridors."""
    return {
        "city": "Pune",
        "corridors": [
            {
                "id": "wakad_hinjewadi",
                "name": "Wakad ↔ Hinjewadi Phases 1-3",
                "hubs_count": 6,
                "avg_solo_cab_inr": 180.0,
                "avg_shared_fare_inr": 70.0,
                "typical_savings_pct": 61.1,
                "peak_hours": "08:30 - 10:30 & 17:30 - 20:00",
            },
            {
                "id": "baner_hinjewadi",
                "name": "Baner / Balewadi ↔ Hinjewadi",
                "hubs_count": 2,
                "avg_solo_cab_inr": 210.0,
                "avg_shared_fare_inr": 85.0,
                "typical_savings_pct": 59.5,
                "peak_hours": "08:30 - 10:30 & 17:30 - 20:00",
            },
            {
                "id": "viman_kharadi",
                "name": "Viman Nagar ↔ Kharadi EON IT Park",
                "hubs_count": 2,
                "avg_solo_cab_inr": 160.0,
                "avg_shared_fare_inr": 60.0,
                "typical_savings_pct": 62.5,
                "peak_hours": "09:00 - 11:00 & 18:00 - 20:30",
            },
        ],
    }
