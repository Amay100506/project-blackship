"""Abstract Base Provider for Mobility Partners."""

from __future__ import annotations

from abc import ABC, abstractmethod
from typing import List, Optional

from app.schemas.schemas import ProviderFareQuote, ProviderStatusInfo


class BaseMobilityProvider(ABC):
    """Abstract base class for all mobility provider integrations.
    
    Adheres to:
    1. Zero-scraping policy: Never scrape or reverse-engineer private endpoints.
    2. Explicit authorization check: Only call verified external endpoints if proper credentials exist.
    3. Honest transparency: If unauthorized or unconfigured, report exact status.
    """

    provider_id: str
    provider_name: str
    auth_mode: str = "oauth2_client_credentials"

    @abstractmethod
    def is_configured(self) -> bool:
        """Check whether valid production credentials exist for this provider."""
        pass

    @abstractmethod
    async def get_quotes(
        self,
        pickup_lat: float,
        pickup_lng: float,
        dropoff_lat: float,
        dropoff_lng: float,
        distance_km: float,
        duration_minutes: int,
        city: str,
        vehicle_category: Optional[str] = None,
    ) -> List[ProviderFareQuote]:
        """Fetch quotes from provider API if configured, or return indicative estimates."""
        pass

    def get_status(self) -> ProviderStatusInfo:
        """Return provider connection and integration status."""
        configured = self.is_configured()
        return ProviderStatusInfo(
            provider_id=self.provider_id,
            provider_name=self.provider_name,
            is_available=configured,
            status_reason=(
                "Official Partner API Connected"
                if configured
                else "Official Partner API Credentials Pending. Displaying Indicative Rate-Card Estimate."
            ),
            auth_mode=self.auth_mode,
        )
