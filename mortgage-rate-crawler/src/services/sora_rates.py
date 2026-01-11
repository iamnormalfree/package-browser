"""SORA Rates Service - Fetches base rates from MAS"""
import re
import asyncio
from typing import Dict, Optional
from datetime import datetime
from pathlib import Path
import json
import structlog

from ..firecrawl import FirecrawlClient

logger = structlog.get_logger(__name__)


class SoraRatesService:
    """
    Service for fetching SORA base rates from MAS.

    Fetches daily compounded SORA rates:
    - 1-Month Compounded SORA
    - 3-Month Compounded SORA
    - 6-Month Compounded SORA
    """

    MAS_URL = "https://eservices.mas.gov.sg/Statistics/dir/DomesticInterestRates.aspx"
    CACHE_FILE = "data/cache/sora_rates_latest.json"
    CACHE_TTL_HOURS = 24  # Refresh daily

    def __init__(self, firecrawl_client: FirecrawlClient):
        """
        Initialize SORA rates service.

        Args:
            firecrawl_client: Firecrawl API client for web scraping
        """
        self.firecrawl = firecrawl_client
        self.cache_path = Path(self.CACHE_FILE)
        self.cache_path.parent.mkdir(parents=True, exist_ok=True)

    async def fetch_current_rates(self) -> Dict[str, float]:
        """
        Fetch current SORA base rates from MAS website.

        Returns:
            Dict with keys: '1M_SORA', '3M_SORA', '6M_SORA'
            Values are rates as floats (e.g., 2.45 for 2.45%)
        """
        logger.info("sora_fetch_started", source="MAS")

        try:
            # Try cache first
            cached_rates = self._load_from_cache()
            if cached_rates:
                logger.info("sora_rates_from_cache", rates=cached_rates)
                return cached_rates

            # Fetch fresh from MAS
            content = await self._fetch_from_mas()
            rates = self._parse_sora_rates(content)

            if rates:
                # Save to cache
                self._save_to_cache(rates)
                logger.info("sora_rates_fetched", rates=rates)
                return rates
            else:
                logger.error("sora_rates_parsing_failed")
                return self._get_fallback_rates()

        except Exception as e:
            logger.error("sora_fetch_failed", error=str(e))
            return self._get_fallback_rates()

    async def _fetch_from_mas(self) -> str:
        """Fetch content from MAS website"""
        response = self.firecrawl.scrape(
            url=self.MAS_URL,
            formats=["markdown"],
            only_main_content=True,
        )

        if not response.success:
            raise Exception(f"Firecrawl error: {response.error}")

        data = response.data or {}
        content = data.get("markdown") or ""

        if not content:
            raise Exception("No content from MAS website")

        return content

    def _parse_sora_rates(self, content: str) -> Optional[Dict[str, float]]:
        """
        Parse SORA rates from MAS markdown content.

        Looks for patterns like:
        - "1-Month Compounded SORA: 2.45%"
        - "3-Month Compounded SORA: 2.50%"
        - "6-Month Compounded SORA: 2.55%"
        """
        rates = {}

        # Pattern: "X-Month Compounded SORA" followed by rate
        patterns = {
            "1M_SORA": r"1-Month\s+Compounded\s+SORA[:\s]*(\d+\.\d+)%?",
            "3M_SORA": r"3-Month\s+Compounded\s+SORA[:\s]*(\d+\.\d+)%?",
            "6M_SORA": r"6-Month\s+Compounded\s+SORA[:\s]*(\d+\.\d+)%?",
        }

        for key, pattern in patterns.items():
            match = re.search(pattern, content, re.IGNORECASE)
            if match:
                rates[key] = float(match.group(1))

        # Validate we got at least 1M and 3M (most important)
        if "1M_SORA" in rates and "3M_SORA" in rates:
            return rates
        else:
            logger.warning("sora_incomplete_rates", found=list(rates.keys()))
            return None

    def _load_from_cache(self) -> Optional[Dict[str, float]]:
        """Load SORA rates from cache if fresh"""
        if not self.cache_path.exists():
            return None

        try:
            with open(self.cache_path, "r") as f:
                data = json.load(f)

            # Check cache age
            cached_time = datetime.fromisoformat(data["fetched_at"])
            age_hours = (datetime.now() - cached_time).total_seconds() / 3600

            if age_hours > self.CACHE_TTL_HOURS:
                logger.info("sora_cache_expired", age_hours=age_hours)
                return None

            return data["rates"]

        except Exception as e:
            logger.warning("sora_cache_load_failed", error=str(e))
            return None

    def _save_to_cache(self, rates: Dict[str, float]):
        """Save SORA rates to cache"""
        data = {
            "fetched_at": datetime.now().isoformat(),
            "rates": rates,
            "source": "MAS",
        }

        try:
            with open(self.cache_path, "w") as f:
                json.dump(data, f, indent=2)
            logger.info("sora_rates_cached")
        except Exception as e:
            logger.warning("sora_cache_save_failed", error=str(e))

    def _get_fallback_rates(self) -> Dict[str, float]:
        """
        Return fallback SORA rates if fetching fails.

        Uses recent historical rates as fallback.
        """
        logger.warning("sora_using_fallback_rates")
        return {
            "1M_SORA": 2.73,  # Approximate Oct 2024 rate
            "3M_SORA": 2.82,
            "6M_SORA": 2.89,
        }

    def calculate_effective_rate(
        self,
        sora_type: str,
        spread: float
    ) -> Optional[float]:
        """
        Calculate effective rate = SORA base + spread.

        Args:
            sora_type: One of '1M_SORA', '3M_SORA', '6M_SORA'
            spread: Spread in percentage (e.g., 0.98 for 0.98%)

        Returns:
            Effective rate as float or None if rates unavailable
        """
        # Try to get current rates
        rates = asyncio.run(self.fetch_current_rates())

        if sora_type in rates:
            effective = rates[sora_type] + spread
            return round(effective, 2)
        else:
            logger.warning("sora_type_not_found", requested=sora_type)
            return None


# Convenience function for one-off rate fetching
async def fetch_sora_rates(firecrawl_client: FirecrawlClient) -> Dict[str, float]:
    """
    Convenience function to fetch SORA rates.

    Args:
        firecrawl_client: Firecrawl API client

    Returns:
        Dict with current SORA rates
    """
    service = SoraRatesService(firecrawl_client)
    return await service.fetch_current_rates()
