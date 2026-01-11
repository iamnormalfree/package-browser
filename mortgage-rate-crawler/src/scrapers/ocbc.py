"""OCBC Bank scraper for mortgage rates"""
import re
from typing import List, Optional
from bs4 import BeautifulSoup
import structlog

from .base import BaseScraper
from ..models import (
    MortgageRatePackage,
    PropertyType,
    LoanPurpose,
    RateType,
    RateBreakdown,
)

logger = structlog.get_logger(__name__)


class OCBCScraper(BaseScraper):
    """
    OCBC Bank mortgage rate scraper.

    OCBC rates page structure:
    - Simple HTML table with package names and rates
    - Clear section headers for different property types
    - Rate format: "X.XX% p.a." or "3M SORA + X.XX%"
    """

    def extract_rates(self, content: str) -> List[MortgageRatePackage]:
        """
        Extract mortgage rates from OCBC page content.

        Args:
            content: HTML or markdown content from page

        Returns:
            List of MortgageRatePackage objects
        """
        packages = []

        # Try markdown parsing first (from Firecrawl)
        if "SORA" in content and not content.startswith("<"):
            packages = self._parse_markdown(content)
        else:
            # Fall back to HTML parsing
            soup = self._parse_html(content)
            packages = self._parse_html_table(soup)

        logger.info(
            "ocbc_rates_extracted",
            packages_count=len(packages),
        )

        return packages

    def _parse_markdown(self, markdown: str) -> List[MortgageRatePackage]:
        """Parse rates from markdown content"""
        packages = []
        lines = markdown.split("\n")

        current_property_type = PropertyType.PRIVATE
        current_purpose = LoanPurpose.PURCHASE

        # Look for promotional rates section (OCBC format)
        # Example: "Year 1: 1M COMPOUNDED SORA + 0.98%"
        i = 0
        while i < len(lines):
            line = lines[i].strip()

            # Detect property type sections
            if "HDB" in line.upper() and ("LOAN" in line.upper() or "HOME" in line.upper()):
                current_property_type = PropertyType.HDB
            elif "PRIVATE" in line.upper() and ("LOAN" in line.upper() or "HOME" in line.upper()):
                current_property_type = PropertyType.PRIVATE

            # Detect purpose sections
            if "REFINANC" in line.upper():
                current_purpose = LoanPurpose.REFINANCE
            elif "PURCHASE" in line.upper() or "NEW PURCHASE" in line.upper():
                current_purpose = LoanPurpose.PURCHASE

            # Look for promotional rates header (OCBC format)
            # "Promotional rates for 1M Compounded SORA pricing package"
            if re.search(r"Promotional rates for.*SORA.*package", line, re.IGNORECASE):
                # Found header, now collect all Year lines and Thereafter
                rate_breakdown_list = []
                package_name_parts = []

                # Start collecting from next line
                temp_i = i + 1
                while temp_i < len(lines):
                    temp_line = lines[temp_i].strip()

                    # Skip blank lines
                    if not temp_line:
                        temp_i += 1
                        continue

                    # Match "Year X: ..."
                    year_match = re.match(r"Year\s+(\d+):\s+(.*)", temp_line, re.IGNORECASE)
                    # Match "Thereafter: ..."
                    thereafter_match = re.match(r"Thereafter:\s+(.*)", temp_line, re.IGNORECASE)

                    if year_match:
                        year_num = int(year_match.group(1))
                        rate_text = year_match.group(2)
                        rate = self._extract_rate_from_text(rate_text)

                        if rate:
                            rate_type = self._determine_rate_type(rate_text)
                            spread_match = re.search(r"[+\-]\s*([\d.]+)\s*%", rate_text)
                            spread = float(spread_match.group(1)) if spread_match else 0.0

                            # Approximate SORA base (assume current SORA around 0%)
                            base_rate = 0.0 if spread > 0 else None

                            rate_breakdown_list.append(
                                RateBreakdown(
                                    year_start=year_num,
                                    year_end=year_num,
                                    rate_percent=spread,  # For SORA packages, show spread as rate
                                    rate_type=rate_type,
                                    base_rate=base_rate,
                                    spread=spread if spread > 0 else None,
                                )
                            )

                            if not package_name_parts:
                                # Extract package name from rate text (use Year 1 rate)
                                if "1M" in rate_text.upper():
                                    package_name_parts.append("1M SORA")
                                elif "3M" in rate_text.upper():
                                    package_name_parts.append("3M SORA")
                                elif "6M" in rate_text.upper():
                                    package_name_parts.append("6M SORA")
                                package_name_parts.append(f"+ {spread:.2f}%")

                        temp_i += 1

                    elif thereafter_match:
                        rate_text = thereafter_match.group(1)
                        rate = self._extract_rate_from_text(rate_text)

                        if rate:
                            rate_type = self._determine_rate_type(rate_text)
                            spread_match = re.search(r"[+\-]\s*([\d.]+)\s*%", rate_text)
                            spread = float(spread_match.group(1)) if spread_match else 0.0
                            base_rate = 0.0 if spread > 0 else None

                            last_year = rate_breakdown_list[-1].year_end if rate_breakdown_list else 2
                            rate_breakdown_list.append(
                                RateBreakdown(
                                    year_start=last_year + 1,
                                    year_end=None,  # Ongoing
                                    rate_percent=spread,  # Show spread as rate
                                    rate_type=rate_type,
                                    base_rate=base_rate,
                                    spread=spread if spread > 0 else None,
                                )
                            )

                        temp_i += 1
                        break  # Thereafter is the last line in rate section

                    else:
                        # No more rate lines, stop collecting
                        break

                # Create package if we found rates
                if rate_breakdown_list:
                    package_name = " ".join(package_name_parts) if package_name_parts else "SORA Package"

                    package = self._create_package(
                        package_name=package_name,
                        rate_breakdown=rate_breakdown_list,
                        property_types=[current_property_type],
                        purposes=[current_purpose],
                        lock_in_months=24,  # Default OCBC lock-in
                    )
                    packages.append(package)
                    i = temp_i
                    continue

            i += 1

        return packages

    def _parse_html_table(self, soup: BeautifulSoup) -> List[MortgageRatePackage]:
        """Parse rates from HTML table"""
        packages = []

        # Find all rate tables
        tables = soup.find_all("table")

        for table in tables:
            # Detect context from table headers or surrounding text
            property_type = self._detect_property_type(table)
            purpose = self._detect_purpose(table)

            # Find all rows with rate data
            rows = table.find_all("tr")

            for row in rows:
                cells = row.find_all(["td", "th"])
                if len(cells) < 2:
                    continue

                # Extract package name from first column
                package_name = cells[0].get_text(strip=True)

                # Extract rate from second column
                rate_text = cells[1].get_text(strip=True)
                rate = self._extract_rate_from_text(rate_text)

                if not rate or not package_name or len(package_name) < 3:
                    continue

                # Skip header rows
                if "package" in package_name.lower() or "rate" in package_name.lower():
                    continue

                # Determine rate type
                rate_type = self._determine_rate_type(rate_text)

                # Extract lock-in period (if present)
                lock_in = 24  # Default
                if len(cells) >= 3:
                    lock_in_text = cells[2].get_text(strip=True)
                    lock_in_match = re.search(r"(\d+)", lock_in_text)
                    if lock_in_match:
                        lock_in = int(lock_in_match.group(1))

                # Create rate breakdown
                rate_breakdown = self._create_rate_breakdown(
                    rate_text, rate, rate_type
                )

                # Create package
                package = self._create_package(
                    package_name=package_name,
                    rate_breakdown=rate_breakdown,
                    property_types=[property_type],
                    purposes=[purpose],
                    lock_in_months=lock_in,
                )
                packages.append(package)

        return packages

    def _detect_property_type(self, element) -> PropertyType:
        """Detect property type from element context"""
        text = element.get_text().upper()

        if "HDB" in text:
            return PropertyType.HDB
        elif "EC" in text or "EXECUTIVE CONDO" in text:
            return PropertyType.EC
        else:
            return PropertyType.PRIVATE

    def _detect_purpose(self, element) -> LoanPurpose:
        """Detect loan purpose from element context"""
        text = element.get_text().upper()

        if "REFINANC" in text:
            return LoanPurpose.REFINANCE
        else:
            return LoanPurpose.PURCHASE

    def _determine_rate_type(self, rate_text: str) -> RateType:
        """Determine rate type from rate text"""
        rate_text_upper = rate_text.upper()

        if "SORA" in rate_text_upper:
            if "3M" in rate_text_upper or "3-MONTH" in rate_text_upper:
                return RateType.SORA_3M
            elif "6M" in rate_text_upper or "6-MONTH" in rate_text_upper:
                return RateType.SORA_6M
            elif "1M" in rate_text_upper or "1-MONTH" in rate_text_upper:
                return RateType.SORA_1M
            else:
                return RateType.SORA_3M  # Default to 3M

        elif "FHR" in rate_text_upper or "FIXED" in rate_text_upper:
            return RateType.FHR

        elif "BOARD" in rate_text_upper:
            return RateType.BOARD_RATE

        else:
            return RateType.FIXED

    def _create_rate_breakdown(
        self,
        rate_text: str,
        total_rate: float,
        rate_type: RateType
    ) -> List[RateBreakdown]:
        """Create rate breakdown from rate text"""

        # Parse for SORA + spread format
        if "SORA" in rate_text.upper():
            # Extract spread
            spread_match = re.search(r"[+\-]\s*([\d.]+)\s*%", rate_text)
            spread = float(spread_match.group(1)) if spread_match else 0.0

            # SORA base rate (approximate current rate)
            sora_base = total_rate - spread

            return [
                RateBreakdown(
                    year_start=1,
                    year_end=None,  # Ongoing
                    rate_percent=total_rate,
                    rate_type=rate_type,
                    base_rate=sora_base,
                    spread=spread,
                )
            ]

        # Fixed rate (single period)
        else:
            return [
                RateBreakdown(
                    year_start=1,
                    year_end=None,
                    rate_percent=total_rate,
                    rate_type=rate_type,
                )
            ]

    def _extract_multi_year_rates(
        self,
        rate_text: str
    ) -> Optional[List[RateBreakdown]]:
        """
        Extract multi-year rate breakdown (e.g., "1.5% Year 1, 2.0% Year 2-3").

        Returns:
            List of RateBreakdown objects or None if not multi-year
        """
        # Pattern: "X.X% Year Y" or "X.X% Year Y-Z"
        pattern = r"([\d.]+)%.*?Year\s+(\d+)(?:-(\d+))?"
        matches = re.findall(pattern, rate_text, re.IGNORECASE)

        if not matches:
            return None

        breakdowns = []
        for rate, year_start, year_end in matches:
            breakdowns.append(
                RateBreakdown(
                    year_start=int(year_start),
                    year_end=int(year_end) if year_end else int(year_start),
                    rate_percent=float(rate),
                    rate_type=RateType.FIXED,
                )
            )

        return breakdowns if breakdowns else None
