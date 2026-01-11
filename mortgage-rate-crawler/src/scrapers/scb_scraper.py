"""Standard Chartered Bank (SCB) mortgage rate scraper"""
import re
import uuid
from datetime import datetime
from typing import List, Optional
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


class SCBScraper:
    """
    Scraper for Standard Chartered Bank SORA page.

    URL: https://www.sc.com/sg/borrow/mortgages/sora
    Format: HTML table with single 3M SORA package
    """

    def __init__(self, firecrawl_client: FirecrawlClient):
        self.firecrawl = firecrawl_client
        self.bank = Bank.SCB
        self.bank_full_name = "Standard Chartered Bank"

        self.url = "https://www.sc.com/sg/borrow/mortgages/sora"

        logger.info(
            "scb_scraper_initialized",
            bank=self.bank.value,
            url=self.url,
        )

    async def scrape(self) -> List[MortgageRatePackage]:
        """
        Scrape SCB SORA page.

        Returns:
            List of mortgage rate packages (typically 1 package)
        """
        logger.info("scb_scrape_started", url=self.url)

        try:
            response = self.firecrawl.scrape(
                url=self.url,
                formats=["markdown"],
                only_main_content=True,
            )

            if not response.success:
                logger.error(
                    "scb_scrape_failed",
                    url=self.url,
                    error=response.error,
                )
                return []

            data = response.data or {}
            content = data.get("markdown") or ""

            if not content:
                logger.error("scb_no_content", url=self.url)
                return []

            # Parse package from content
            package = self._parse_package(content)

            if package:
                logger.info(
                    "scb_scrape_completed",
                    url=self.url,
                    packages_found=1,
                )
                return [package]
            else:
                logger.warning("scb_no_package_parsed", url=self.url)
                return []

        except Exception as e:
            logger.error(
                "scb_scrape_error",
                url=self.url,
                error=str(e),
                exc_info=True,
            )
            return []

    def _parse_package(self, content: str) -> Optional[MortgageRatePackage]:
        """
        Parse the SCB SORA package from markdown content.

        Expected format:
        | Year 1 | 3M Compounded SORA + 1.00% p.a. |
        | Year 2 | 3M Compounded SORA + 1.00% p.a. |
        | Year 3 | 3M Compounded SORA + 1.00% p.a. |
        | Thereafter | 3M Compounded SORA + 1.00% p.a. |
        | Lock-in Period | 2 years |
        | Minimum Loan Amount | S$100,000 |
        """
        try:
            rate_breakdown = []
            lock_in_months = 24  # Default
            min_loan_amount = None

            # Find the rate table
            lines = content.split("\n")

            for line in lines:
                line = line.strip()

                # Parse rate rows
                if "|" in line and "Year" in line and "SORA" in line:
                    # Example: | Year 1 | 3M Compounded SORA + 1.00% p.a. |
                    parts = [p.strip() for p in line.split("|") if p.strip()]

                    if len(parts) < 2:
                        continue

                    period = parts[0]
                    rate_str = parts[1]

                    # Parse period
                    year_start = None
                    year_end = None

                    if "Year 1" in period:
                        year_start, year_end = 1, 1
                    elif "Year 2" in period:
                        year_start, year_end = 2, 2
                    elif "Year 3" in period:
                        year_start, year_end = 3, 3
                    elif "Thereafter" in period:
                        year_start = 4
                        year_end = None  # Ongoing
                    else:
                        continue

                    # Parse rate: "3M Compounded SORA + 1.00% p.a."
                    spread_match = re.search(r'(\d+\.?\d*)%', rate_str)
                    if not spread_match:
                        continue

                    spread = float(spread_match.group(1))

                    # Determine SORA type
                    if "1M" in rate_str:
                        rate_type = RateType.SORA_1M
                    elif "3M" in rate_str:
                        rate_type = RateType.SORA_3M
                    elif "6M" in rate_str:
                        rate_type = RateType.SORA_6M
                    else:
                        rate_type = RateType.SORA_3M  # Default

                    rate_breakdown.append(RateBreakdown(
                        year_start=year_start,
                        year_end=year_end,
                        rate_percent=spread,
                        rate_type=rate_type,
                        base_rate=None,  # SORA is variable
                        spread=spread,
                    ))

                # Parse lock-in period
                elif "|" in line and "Lock-in Period" in line:
                    # Example: | Lock-in Period | 2 years |
                    parts = [p.strip() for p in line.split("|") if p.strip()]
                    if len(parts) >= 2:
                        lock_in_str = parts[1]
                        years_match = re.search(r'(\d+)\s*years?', lock_in_str, re.IGNORECASE)
                        if years_match:
                            lock_in_months = int(years_match.group(1)) * 12

                # Parse minimum loan amount
                elif "|" in line and "Minimum Loan Amount" in line:
                    # Example: | Minimum Loan Amount | S$100,000 |
                    parts = [p.strip() for p in line.split("|") if p.strip()]
                    if len(parts) >= 2:
                        amount_str = parts[1]
                        # Remove currency symbols and commas
                        amount_str = re.sub(r'[S$,]', '', amount_str)
                        amount_match = re.search(r'(\d+)', amount_str)
                        if amount_match:
                            min_loan_amount = float(amount_match.group(1))

            if not rate_breakdown:
                logger.warning("scb_no_rates_in_content")
                return None

            # Package name
            package_name = "3M Compounded SORA"

            # Determine package type
            package_type = rate_breakdown[0].rate_type

            # Generate canonical key
            canonical_key = self._generate_canonical_key(rate_breakdown)

            # Create package
            package = MortgageRatePackage(
                id=str(uuid.uuid4()),
                canonical_key=canonical_key,
                bank=self.bank,
                bank_full_name=self.bank_full_name,
                package_name=package_name,
                package_type=package_type,
                property_type=[PropertyType.PRIVATE, PropertyType.HDB],
                purpose=[LoanPurpose.PURCHASE, LoanPurpose.REFINANCE],
                rate_breakdown=rate_breakdown,
                lock_in_months=lock_in_months,
                minimum_loan_amount=min_loan_amount,
                crawled_at=datetime.now(),
                source_url=self.url,
                crawl_strategy="firecrawl_scrape",
            )

            logger.info(
                "scb_package_created",
                package_name=package_name,
                canonical_key=canonical_key,
                rate_tiers=len(rate_breakdown),
                lock_in_months=lock_in_months,
                min_loan_amount=min_loan_amount,
            )

            return package

        except Exception as e:
            logger.error(
                "scb_parse_error",
                error=str(e),
                exc_info=True,
            )
            return None

    def _generate_canonical_key(
        self,
        rate_breakdown: List[RateBreakdown]
    ) -> str:
        """
        Generate canonical key for deduplication.

        Format: SCB:{rate_type}_{spread}:All:All
        """
        first_rate = rate_breakdown[0]

        rate_type = first_rate.rate_type.value.replace("_", "")
        spread_value = f"{first_rate.spread:.2f}"

        return f"SCB:{rate_type}_{spread_value}:All:All"
