"""Maybank mortgage rate scraper"""
import re
import uuid
from datetime import datetime
from typing import List, Optional, Dict, Any
import structlog

from ..models import (
    MortgageRatePackage,
    Bank,
    PropertyType,
    LoanPurpose,
    RateType,
    RateBreakdown,
)
from ..firecrawl import FirecrawlClient

logger = structlog.get_logger(__name__)


class MaybankScraper:
    """
    Scraper for Maybank SORA rates page.

    URL: https://www.maybank2u.com.sg/en/rates/rates-sora.page
    Format: HTML table with multiple SORA packages
    """

    def __init__(self, firecrawl_client: FirecrawlClient):
        self.firecrawl = firecrawl_client
        self.bank = Bank.MAYBANK
        self.bank_full_name = "Malayan Banking Berhad"

        self.url = "https://www.maybank2u.com.sg/en/rates/rates-sora.page"

        logger.info(
            "maybank_scraper_initialized",
            bank=self.bank.value,
            url=self.url,
        )

    async def scrape(self) -> List[MortgageRatePackage]:
        """
        Scrape Maybank SORA rates page.

        Returns:
            List of mortgage rate packages
        """
        logger.info("maybank_scrape_started", url=self.url)

        try:
            response = self.firecrawl.scrape(
                url=self.url,
                formats=["markdown"],
                only_main_content=True,
            )

            if not response.success:
                logger.error(
                    "maybank_scrape_failed",
                    url=self.url,
                    error=response.error,
                )
                return []

            data = response.data or {}
            content = data.get("markdown") or ""

            if not content:
                logger.error("maybank_no_content", url=self.url)
                return []

            # Parse packages from content
            packages = self._parse_packages(content)

            logger.info(
                "maybank_scrape_completed",
                url=self.url,
                packages_found=len(packages),
            )

            return packages

        except Exception as e:
            logger.error(
                "maybank_scrape_error",
                url=self.url,
                error=str(e),
                exc_info=True,
            )
            return []

    def _parse_packages(self, content: str) -> List[MortgageRatePackage]:
        """
        Parse rate packages from markdown content.

        Expected format:
        | Year 1 | 3.30% p.a. |
        | Year 2 | 3.30% p.a. |
        | Thereafter | 1M Compounded SORA + 1.00% p.a. |
        """
        packages = []

        try:
            # Split content into sections by package headers
            # Look for patterns like "Package Name" or rate structure indicators
            lines = content.split("\n")

            current_package_data = []
            package_name = None

            for i, line in enumerate(lines):
                line = line.strip()

                # Skip empty lines
                if not line:
                    continue

                # Detect package boundaries by looking for headers or year patterns
                if "Year 1" in line and "|" in line:
                    # Start of a new rate table
                    if current_package_data:
                        # Parse previous package
                        package = self._create_package_from_lines(
                            current_package_data,
                            package_name or f"SORA Package {len(packages) + 1}"
                        )
                        if package:
                            packages.append(package)

                    # Start new package
                    current_package_data = [line]

                    # Try to find package name from context (look backwards)
                    for j in range(max(0, i-5), i):
                        prev_line = lines[j].strip()
                        if prev_line and not prev_line.startswith("|") and len(prev_line) < 100:
                            # Potential package name
                            if "SORA" in prev_line.upper() or "%" in prev_line:
                                package_name = prev_line
                                break

                elif current_package_data and "|" in line:
                    # Continue current package
                    current_package_data.append(line)

            # Parse last package
            if current_package_data:
                package = self._create_package_from_lines(
                    current_package_data,
                    package_name or f"SORA Package {len(packages) + 1}"
                )
                if package:
                    packages.append(package)

            logger.info(
                "maybank_packages_parsed",
                total_packages=len(packages),
            )

        except Exception as e:
            logger.error(
                "maybank_parse_error",
                error=str(e),
                exc_info=True,
            )

        return packages

    def _create_package_from_lines(
        self,
        lines: List[str],
        package_name: str
    ) -> Optional[MortgageRatePackage]:
        """
        Create a package from rate table lines.

        Args:
            lines: List of table row lines
            package_name: Name of the package

        Returns:
            MortgageRatePackage or None if parsing fails
        """
        try:
            rate_breakdown = []

            for line in lines:
                # Parse table rows: | Year X | Rate |
                parts = [p.strip() for p in line.split("|") if p.strip()]

                if len(parts) < 2:
                    continue

                period = parts[0]
                rate_str = parts[1]

                # Parse period (Year 1, Year 2, Thereafter, etc.)
                year_start = None
                year_end = None

                if "Year 1" in period:
                    year_start, year_end = 1, 1
                elif "Year 2" in period:
                    year_start, year_end = 2, 2
                elif "Year 3" in period:
                    year_start, year_end = 3, 3
                elif "Thereafter" in period or "Year 4 onwards" in period:
                    year_start = 4
                    year_end = None  # Ongoing
                else:
                    continue

                # Parse rate
                # Examples:
                # - "3.30% p.a."
                # - "1M Compounded SORA + 1.00% p.a."
                # - "3M Compounded SORA + 0.85% p.a."

                if "SORA" in rate_str.upper():
                    # Variable rate with SORA
                    spread_match = re.search(r'(\d+\.?\d*)%', rate_str)
                    spread = float(spread_match.group(1)) if spread_match else 0.0

                    # Determine SORA type
                    if "1M" in rate_str.upper():
                        rate_type = RateType.SORA_1M
                    elif "3M" in rate_str.upper():
                        rate_type = RateType.SORA_3M
                    elif "6M" in rate_str.upper():
                        rate_type = RateType.SORA_6M
                    else:
                        rate_type = RateType.SORA_3M  # Default

                    rate_breakdown.append(RateBreakdown(
                        year_start=year_start,
                        year_end=year_end,
                        rate_percent=spread,  # Store spread as rate_percent
                        rate_type=rate_type,
                        base_rate=None,  # SORA is variable
                        spread=spread,
                    ))
                else:
                    # Fixed rate
                    rate_match = re.search(r'(\d+\.?\d*)%', rate_str)
                    if not rate_match:
                        continue

                    rate = float(rate_match.group(1))

                    rate_breakdown.append(RateBreakdown(
                        year_start=year_start,
                        year_end=year_end,
                        rate_percent=rate,
                        rate_type=RateType.FIXED,
                        base_rate=None,
                        spread=None,
                    ))

            if not rate_breakdown:
                logger.warning(
                    "maybank_no_rates_parsed",
                    package_name=package_name,
                )
                return None

            # Determine package type from rate breakdown
            package_type = rate_breakdown[0].rate_type

            # Generate canonical key
            canonical_key = self._generate_canonical_key(package_name, rate_breakdown)

            # Create package
            package = MortgageRatePackage(
                id=str(uuid.uuid4()),
                canonical_key=canonical_key,
                bank=self.bank,
                bank_full_name=self.bank_full_name,
                package_name=package_name.strip(),
                package_type=package_type,
                property_type=[PropertyType.PRIVATE, PropertyType.HDB],  # Assume both
                purpose=[LoanPurpose.PURCHASE, LoanPurpose.REFINANCE],  # Assume both
                rate_breakdown=rate_breakdown,
                lock_in_months=24,  # Default assumption
                crawled_at=datetime.now(),
                source_url=self.url,
                crawl_strategy="firecrawl_scrape",
            )

            logger.info(
                "maybank_package_created",
                package_name=package_name,
                canonical_key=canonical_key,
                rate_tiers=len(rate_breakdown),
            )

            return package

        except Exception as e:
            logger.error(
                "maybank_package_creation_error",
                package_name=package_name,
                error=str(e),
                exc_info=True,
            )
            return None

    def _generate_canonical_key(
        self,
        package_name: str,
        rate_breakdown: List[RateBreakdown]
    ) -> str:
        """
        Generate canonical key for deduplication.

        Format: MAYBANK:{rate_type}_{first_rate}:{property}:{purpose}
        """
        first_rate = rate_breakdown[0]

        rate_type = first_rate.rate_type.value.replace("_", "")
        rate_value = f"{first_rate.rate_percent:.2f}"

        # Simplified - assume both property types and purposes
        return f"MAYBANK:{rate_type}_{rate_value}:All:All"
