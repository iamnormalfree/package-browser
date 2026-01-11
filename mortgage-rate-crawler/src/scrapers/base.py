"""Base scraper class for all bank scrapers"""
import re
import json
from abc import ABC, abstractmethod
from typing import List, Dict, Any, Optional
from datetime import datetime, timedelta
from pathlib import Path
from bs4 import BeautifulSoup
import structlog

from ..models import (
    Bank,
    MortgageRatePackage,
    PropertyType,
    LoanPurpose,
    RateType,
    RateBreakdown,
    PackageFeatures,
)
from ..firecrawl import FirecrawlClient
from ..utils.canonical import generate_canonical_key

logger = structlog.get_logger(__name__)


class ScrapingException(Exception):
    """Base exception for scraping errors"""
    pass


class BaseScraper(ABC):
    """
    Abstract base class for all bank scrapers.

    Provides:
    - Fallback strategy pattern (Firecrawl → Cache)
    - HTML parsing utilities
    - Rate extraction helpers
    - Validation and error handling
    """

    def __init__(
        self,
        bank: Bank,
        config: Dict[str, Any],
        firecrawl: FirecrawlClient,
        cache_dir: str = "data/cache",
    ):
        """Initialize base scraper"""
        self.bank = bank
        self.config = config
        self.firecrawl = firecrawl
        self.cache_dir = Path(cache_dir)
        self.cache_dir.mkdir(parents=True, exist_ok=True)

        self.url = config.get("url")
        self.bank_full_name = config.get("bank_full_name")
        self.firecrawl_tool = config.get("firecrawl_tool", "scrape")
        self.wait_for = config.get("wait_for_ms")

        logger.info(
            "scraper_initialized",
            bank=self.bank.value,
            url=self.url,
        )

    async def scrape(self) -> List[MortgageRatePackage]:
        """
        Main scraping method with fallback strategies.

        Returns:
            List of mortgage rate packages
        """
        logger.info("scrape_started", bank=self.bank.value)

        strategies = [
            ("firecrawl", self._scrape_with_firecrawl),
            ("cache", self._load_from_cache),
        ]

        for strategy_name, strategy_func in strategies:
            try:
                # Handle both async and sync strategies
                if strategy_name == "cache":
                    content = strategy_func()
                else:
                    content = await strategy_func()
                if content:
                    packages = self.extract_rates(content)
                    if packages:
                        validated = self._validate_packages(packages)
                        if strategy_name == "firecrawl":
                            self._cache_content(content)
                        logger.info(
                            "scrape_completed",
                            bank=self.bank.value,
                            strategy=strategy_name,
                            packages_count=len(validated),
                        )
                        return validated
            except Exception as e:
                logger.warning(
                    "strategy_failed",
                    bank=self.bank.value,
                    strategy=strategy_name,
                    error=str(e),
                )
                continue

        raise ScrapingException(f"All strategies failed for {self.bank.value}")

    async def _scrape_with_firecrawl(self) -> str:
        """Scrape using Firecrawl API"""
        kwargs = {}
        if self.wait_for:
            kwargs["wait_for"] = self.wait_for

        response = self.firecrawl.scrape(
            url=self.url,
            formats=["markdown", "html"],
            only_main_content=True,
            **kwargs,
        )

        if not response.success:
            raise ScrapingException(f"Firecrawl error: {response.error}")

        data = response.data or {}
        content = data.get("markdown") or data.get("html") or ""

        if not content:
            raise ScrapingException("No content from Firecrawl")

        return content

    def _load_from_cache(self) -> Optional[str]:
        """Load from cache (14-day TTL)"""
        cache_file = self.cache_dir / f"{self.bank.value.lower()}_latest.html"
        if not cache_file.exists():
            return None

        cache_age = datetime.now() - datetime.fromtimestamp(cache_file.stat().st_mtime)
        if cache_age > timedelta(days=14):
            return None

        with open(cache_file, "r", encoding="utf-8") as f:
            return f.read()

    def _cache_content(self, content: str):
        """Save content to cache"""
        cache_file = self.cache_dir / f"{self.bank.value.lower()}_latest.html"
        with open(cache_file, "w", encoding="utf-8") as f:
            f.write(content)

    def _validate_packages(self, packages: List[MortgageRatePackage]) -> List[MortgageRatePackage]:
        """Validate packages meet quality standards"""
        if len(packages) < 5:
            logger.warning("low_package_count", bank=self.bank.value, count=len(packages))
        return packages

    @abstractmethod
    def extract_rates(self, content: str) -> List[MortgageRatePackage]:
        """Extract rates from content - must be implemented by subclass"""
        pass

    # Helper methods
    def _parse_html(self, html: str) -> BeautifulSoup:
        """Parse HTML with BeautifulSoup"""
        return BeautifulSoup(html, "html.parser")

    def _extract_rate_from_text(self, text: str) -> Optional[float]:
        """Extract rate percentage from text like '2.45%' or '3M SORA + 0.70%'"""
        pattern = r'(\d+\.?\d*)\s*%'
        match = re.search(pattern, text)
        return float(match.group(1)) if match else None

    def _create_package(
        self,
        package_name: str,
        rate_breakdown: List[RateBreakdown],
        property_types: List[PropertyType],
        purposes: List[LoanPurpose],
        lock_in_months: int = 24,
        **kwargs,
    ) -> MortgageRatePackage:
        """Create MortgageRatePackage with standard fields"""
        import uuid

        canonical_key = generate_canonical_key(
            bank=self.bank,
            package_name=package_name,
            property_types=property_types,
            purposes=purposes,
        )

        return MortgageRatePackage(
            id=str(uuid.uuid4()),
            canonical_key=canonical_key,
            bank=self.bank,
            bank_full_name=self.bank_full_name,
            package_name=package_name,
            package_type=rate_breakdown[0].rate_type if rate_breakdown else RateType.FIXED,
            property_type=property_types,
            purpose=purposes,
            rate_breakdown=rate_breakdown,
            lock_in_months=lock_in_months,
            crawled_at=datetime.now(),
            source_url=self.url,
            crawl_strategy="firecrawl_scrape",
            features=PackageFeatures(),
            **kwargs,
        )
