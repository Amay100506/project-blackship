"""Geospatial helper utilities for Black Ship ride matching and distance calculations."""

from __future__ import annotations

import math
from typing import List, Tuple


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


def decode_polyline(polyline_str: str) -> List[Tuple[float, float]]:
    """Decode an encoded polyline string into a list of (lat, lng) tuples.
    
    Standard Google Polyline Algorithm format.
    """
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
    buffer_km: float = 0.35,
) -> float:
    """Approximate the route overlap ratio between two polylines in Python.
    
    Samples points along Route A and tests whether they lie within `buffer_km` of Route B.
    Returns a float between 0.0 and 1.0.
    """
    if not route_a_points or not route_b_points:
        return 0.0

    # Sample route_a up to 50 points
    step_a = max(1, len(route_a_points) // 50)
    samples_a = route_a_points[::step_a]

    # Sample route_b for distance checks
    step_b = max(1, len(route_b_points) // 50)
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
    stop_delay_minutes: float = 3.0,
) -> float:
    """Estimate total detour time in minutes for picking up and dropping off an additional passenger.
    
    Assumes Pune intra-city average speed of 25 km/h + pickup overhead.
    """
    total_detour_km = pickup_dist_km + destination_dist_km
    driving_minutes = (total_detour_km / average_speed_kmh) * 60.0
    return driving_minutes + stop_delay_minutes
