"""Geospatial helper utilities for Black Ship ride matching and distance calculations."""

from __future__ import annotations

import math
from typing import Dict, List, Optional, Tuple


def haversine(lat1: float, lon1: float, lat2: float, lon2: float) -> float:
    """Calculate the great circle distance between two points on the Earth in kilometers.
    
    Formula:
        a = sin²(Δφ/2) + cos(φ1) ⋅ cos(φ2) ⋅ sin²(Δλ/2)
        c = 2 ⋅ atan2(√a, √(1−a))
        d = R ⋅ c
    """
    R = 6371.0  # Earth's radius in kilometers

    phi1 = math.radians(lat1)
    phi2 = math.radians(lat2)
    delta_phi = math.radians(lat2 - lat1)
    delta_lambda = math.radians(lon2 - lon1)

    a = (
        math.sin(delta_phi / 2.0) ** 2
        + math.cos(phi1) * math.cos(phi2) * math.sin(delta_lambda / 2.0) ** 2
    )
    c = 2.0 * math.atan2(math.sqrt(a), math.sqrt(1.0 - a))
    return R * c


def midpoint(lat1: float, lon1: float, lat2: float, lon2: float) -> Tuple[float, float]:
    """Calculate the geographic midpoint between two coordinates."""
    phi1 = math.radians(lat1)
    lambda1 = math.radians(lon1)
    phi2 = math.radians(lat2)
    delta_lambda = math.radians(lon2 - lon1)

    Bx = math.cos(phi2) * math.cos(delta_lambda)
    By = math.cos(phi2) * math.sin(delta_lambda)

    phi3 = math.atan2(
        math.sin(phi1) + math.sin(phi2),
        math.sqrt((math.cos(phi1) + Bx) ** 2 + By ** 2),
    )
    lambda3 = lambda1 + math.atan2(By, math.cos(phi1) + Bx)

    return math.degrees(phi3), (math.degrees(lambda3) + 540) % 360 - 180


def calculate_bearing(lat1: float, lon1: float, lat2: float, lon2: float) -> float:
    """Calculate the forward compass bearing from point 1 to point 2 in degrees [0, 360)."""
    phi1 = math.radians(lat1)
    phi2 = math.radians(lat2)
    delta_lambda = math.radians(lon2 - lon1)

    y = math.sin(delta_lambda) * math.cos(phi2)
    x = math.cos(phi1) * math.sin(phi2) - math.sin(phi1) * math.cos(phi2) * math.cos(delta_lambda)

    initial_bearing = math.degrees(math.atan2(y, x))
    return (initial_bearing + 360.0) % 360.0


def decode_polyline(polyline_str: str) -> List[Tuple[float, float]]:
    """Decode an encoded polyline string into a list of (lat, lng) tuples."""
    coordinates = []
    index = 0
    lat = 0
    lng = 0
    length = len(polyline_str)

    while index < length:
        shift = 0
        result = 0
        while True:
            byte = ord(polyline_str[index]) - 63
            index += 1
            result |= (byte & 0x1F) << shift
            shift += 5
            if byte < 0x20:
                break
        dlat = ~(result >> 1) if (result & 1) else (result >> 1)
        lat += dlat

        shift = 0
        result = 0
        while True:
            byte = ord(polyline_str[index]) - 63
            index += 1
            result |= (byte & 0x1F) << shift
            shift += 5
            if byte < 0x20:
                break
        dlng = ~(result >> 1) if (result & 1) else (result >> 1)
        lng += dlng

        coordinates.append((lat / 1e5, lng / 1e5))

    return coordinates


def encode_polyline(points: List[Tuple[float, float]]) -> str:
    """Encode a list of (lat, lng) coordinates into a Google Polyline string."""
    result = []
    last_lat = 0
    last_lng = 0

    for lat, lng in points:
        lat_e5 = int(round(lat * 1e5))
        lng_e5 = int(round(lng * 1e5))

        d_lat = lat_e5 - last_lat
        d_lng = lng_e5 - last_lng

        last_lat = lat_e5
        last_lng = lng_e5

        for val in (d_lat, d_lng):
            val = ~(val << 1) if val < 0 else (val << 1)
            while val >= 0x20:
                result.append(chr((0x20 | (val & 0x1F)) + 63))
                val >>= 5
            result.append(chr(val + 63))

    return "".join(result)


def compute_route_overlap_ratio(
    route_a_points: List[Tuple[float, float]],
    route_b_points: List[Tuple[float, float]],
    buffer_km: float = 0.40,
) -> float:
    """Calculate the physical route overlap ratio between two polylines.
    
    Samples points along Route A and tests whether they lie within `buffer_km` of Route B.
    Returns a float between 0.0 and 1.0.
    """
    if not route_a_points or not route_b_points:
        return 0.0

    step_a = max(1, len(route_a_points) // 40)
    samples_a = route_a_points[::step_a]

    step_b = max(1, len(route_b_points) // 40)
    samples_b = route_b_points[::step_b]

    matched_points = 0
    for lat_a, lon_a in samples_a:
        is_close = any(
            haversine(lat_a, lon_a, lat_b, lon_b) <= buffer_km
            for lat_b, lon_b in samples_b
        )
        if is_close:
            matched_points += 1

    return matched_points / len(samples_a) if samples_a else 0.0


def estimate_detour_minutes(
    pickup_dist_km: float,
    destination_dist_km: float,
    average_speed_kmh: float = 25.0,
    stop_delay_minutes: float = 2.5,
) -> float:
    """Estimate total detour time in minutes for picking up and dropping off an additional passenger.
    
    Assumes Pune intra-city average corridor speed of 25 km/h + pickup transition overhead.
    """
    total_detour_km = pickup_dist_km + destination_dist_km
    driving_minutes = (total_detour_km / average_speed_kmh) * 60.0
    return round(driving_minutes + stop_delay_minutes, 1)


# ── Canonical Pune Pilot Commute Corridors ───────────────────────────────────────

PUNE_CANONICAL_CORRIDORS: Dict[str, Dict[str, Any]] = {
    "WAKAD_HINJEWADI": {
        "name": "Wakad – Hinjewadi IT Park Corridor",
        "origin_center": (18.5995, 73.7640),      # Wakad Chowk / Datta Mandir
        "dest_center": (18.5865, 73.7250),        # Hinjewadi Ph 1 & 2 centroid
        "primary_bearing": 245.0,
        "tolerance_km": 3.0,
    },
    "BANER_HINJEWADI": {
        "name": "Baner – Hinjewadi Corridor",
        "origin_center": (18.5590, 73.7780),      # Baner High Street
        "dest_center": (18.5865, 73.7250),        # Hinjewadi IT Park
        "primary_bearing": 305.0,
        "tolerance_km": 3.5,
    },
    "VIMAN_KHARADI": {
        "name": "Viman Nagar – Kharadi EON Corridor",
        "origin_center": (18.5670, 73.9140),      # Viman Nagar Phoenix
        "dest_center": (18.5520, 73.9510),        # Kharadi EON Free Zone
        "primary_bearing": 115.0,
        "tolerance_km": 3.0,
    },
    "KOTHRUD_SHIVAJINAGAR": {
        "name": "Kothrud – Shivajinagar / University Corridor",
        "origin_center": (18.5074, 73.8077),      # Kothrud Stand
        "dest_center": (18.5314, 73.8446),        # Shivajinagar / COEP
        "primary_bearing": 55.0,
        "tolerance_km": 3.0,
    },
}


def assign_corridor_cluster(
    pickup_lat: float,
    pickup_lng: float,
    dest_lat: float,
    dest_lng: float,
) -> Dict[str, Any]:
    """Identify which canonical Pune commute corridor a journey belongs to."""
    best_corridor = None
    min_dist_sum = float("inf")

    journey_bearing = calculate_bearing(pickup_lat, pickup_lng, dest_lat, dest_lng)

    for cid, cinfo in PUNE_CANONICAL_CORRIDORS.items():
        d_orig = haversine(pickup_lat, pickup_lng, cinfo["origin_center"][0], cinfo["origin_center"][1])
        d_dest = haversine(dest_lat, dest_lng, cinfo["dest_center"][0], cinfo["dest_center"][1])
        total_d = d_orig + d_dest

        # Check if bearing is roughly aligned (within 60 degrees)
        bearing_diff = abs(journey_bearing - cinfo["primary_bearing"])
        bearing_diff = min(bearing_diff, 360 - bearing_diff)

        if total_d <= cinfo["tolerance_km"] * 2 and bearing_diff <= 75:
            if total_d < min_dist_sum:
                min_dist_sum = total_d
                best_corridor = {
                    "corridor_id": cid,
                    "name": cinfo["name"],
                    "origin_distance_km": round(d_orig, 2),
                    "dest_distance_km": round(d_dest, 2),
                    "bearing_deg": round(journey_bearing, 1),
                }

    if not best_corridor:
        # Custom / unclassified urban corridor
        best_corridor = {
            "corridor_id": "CUSTOM_PUNE",
            "name": f"Custom Corridor ({journey_bearing:.0f}° bearing)",
            "origin_distance_km": 0.0,
            "dest_distance_km": 0.0,
            "bearing_deg": round(journey_bearing, 1),
        }

    return best_corridor


def is_reverse_commute_pair(
    pickup_a_lat: float, pickup_a_lng: float,
    dest_a_lat: float, dest_a_lng: float,
    pickup_b_lat: float, pickup_b_lng: float,
    dest_b_lat: float, dest_b_lng: float,
    max_proximity_km: float = 2.0,
) -> Tuple[bool, float, float]:
    """Check if Journey B is the return / reverse leg of Journey A.
    
    Reverse condition:
        Pickup of B is close to Destination of A (B_start ~ A_end) AND
        Destination of B is close to Pickup of A (B_end ~ A_start).
    
    Returns (is_reverse, start_to_end_distance_km, end_to_start_distance_km).
    """
    d_a_end_to_b_start = haversine(dest_a_lat, dest_a_lng, pickup_b_lat, pickup_b_lng)
    d_b_end_to_a_start = haversine(dest_b_lat, dest_b_lng, pickup_a_lat, pickup_a_lng)

    is_reverse = (
        d_a_end_to_b_start <= max_proximity_km and d_b_end_to_a_start <= max_proximity_km
    )
    return is_reverse, round(d_a_end_to_b_start, 2), round(d_b_end_to_a_start, 2)
