"""City Rate Card Engine for Indicative Mobility Estimates across India."""

from __future__ import annotations

from datetime import datetime, timezone
from typing import Dict, Any, List
from app.schemas.schemas import ProviderFareQuote


CITY_RATE_CARDS: Dict[str, Dict[str, Any]] = {
    "pune": {
        "auto": {"base_km": 1.5, "base_fare": 25.0, "per_km": 17.0, "min_fare": 25.0},
        "bike": {"base_km": 2.0, "base_fare": 20.0, "per_km": 8.5, "min_fare": 20.0},
        "cab_mini": {"base_km": 3.0, "base_fare": 65.0, "per_km": 15.0, "per_min": 1.5, "min_fare": 80.0},
        "cab_sedan": {"base_km": 3.0, "base_fare": 85.0, "per_km": 18.0, "per_min": 2.0, "min_fare": 110.0},
    },
    "bengaluru": {
        "auto": {"base_km": 2.0, "base_fare": 30.0, "per_km": 15.0, "min_fare": 30.0},
        "bike": {"base_km": 2.0, "base_fare": 25.0, "per_km": 9.0, "min_fare": 25.0},
        "cab_mini": {"base_km": 4.0, "base_fare": 100.0, "per_km": 16.0, "per_min": 1.5, "min_fare": 100.0},
        "cab_sedan": {"base_km": 4.0, "base_fare": 120.0, "per_km": 19.0, "per_min": 2.0, "min_fare": 130.0},
    },
    "delhi ncr": {
        "auto": {"base_km": 1.5, "base_fare": 30.0, "per_km": 11.0, "min_fare": 30.0},
        "bike": {"base_km": 2.0, "base_fare": 20.0, "per_km": 8.0, "min_fare": 20.0},
        "cab_mini": {"base_km": 3.0, "base_fare": 60.0, "per_km": 14.0, "per_min": 1.5, "min_fare": 75.0},
        "cab_sedan": {"base_km": 3.0, "base_fare": 80.0, "per_km": 17.0, "per_min": 1.8, "min_fare": 100.0},
    },
    "mumbai": {
        "auto": {"base_km": 1.5, "base_fare": 23.0, "per_km": 15.33, "min_fare": 23.0},
        "bike": {"base_km": 2.0, "base_fare": 20.0, "per_km": 8.5, "min_fare": 20.0},
        "cab_mini": {"base_km": 1.5, "base_fare": 28.0, "per_km": 18.66, "per_min": 1.5, "min_fare": 35.0},
        "cab_sedan": {"base_km": 1.5, "base_fare": 35.0, "per_km": 21.0, "per_min": 2.0, "min_fare": 50.0},
    },
    "default": {
        "auto": {"base_km": 1.5, "base_fare": 25.0, "per_km": 15.0, "min_fare": 25.0},
        "bike": {"base_km": 2.0, "base_fare": 20.0, "per_km": 8.5, "min_fare": 20.0},
        "cab_mini": {"base_km": 3.0, "base_fare": 60.0, "per_km": 15.0, "per_min": 1.5, "min_fare": 80.0},
        "cab_sedan": {"base_km": 3.0, "base_fare": 80.0, "per_km": 18.0, "per_min": 2.0, "min_fare": 100.0},
    },
}


class CityRateCardEngine:
    """Computes indicative rate-card based fares for authorized transparency."""

    @classmethod
    def get_rate_card(cls, city: str) -> Dict[str, Any]:
        normalized = city.strip().lower()
        for key in CITY_RATE_CARDS:
            if key in normalized:
                return CITY_RATE_CARDS[key]
        return CITY_RATE_CARDS["default"]

    @classmethod
    def calculate_indicative_fare(
        cls,
        tier: str,
        distance_km: float,
        duration_minutes: int,
        city: str = "pune",
    ) -> tuple[float, float]:
        """Returns (min_fare, max_fare) for the specified tier."""
        card = cls.get_rate_card(city)
        tier_cfg = card.get(tier, card.get("cab_mini", CITY_RATE_CARDS["default"]["cab_mini"]))

        base_km = tier_cfg["base_km"]
        base_fare = tier_cfg["base_fare"]
        per_km = tier_cfg["per_km"]
        per_min = tier_cfg.get("per_min", 0.0)
        min_fare = tier_cfg.get("min_fare", base_fare)

        extra_km = max(0.0, distance_km - base_km)
        computed = base_fare + (extra_km * per_km) + (duration_minutes * per_min)
        total = max(min_fare, computed)

        # Provide realistic traffic/demand variance range (+/- 6-8%)
        fare_min = round(total * 0.95)
        fare_max = round(total * 1.08)
        return float(fare_min), float(fare_max)
