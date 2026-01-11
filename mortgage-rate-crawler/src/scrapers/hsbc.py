"""HSBC Bank scraper for mortgage rates"""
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


class HSBCScraper(BaseScraper):
    """
    HSBC Bank mortgage rate scraper.

    HSBC rates page structure:
    - Clean HTML with clear rate tables
    - Separate sections for different property types
    - Consistent format: Package Name | Rate | Features
    """

    def extract_rates(self, content: str) -> List[MortgageRatePackage]:
        """
        Extract mortgage rates from HSBC page content.

        Args:
            content: HTML or markdown content from page

        Returns:
            List of MortgageRatePackage objects
        """
        packages = []

        # Parse HTML content
        soup = self._parse_html(content)

        # HSBC typically has rate tables with clear structure
        packages.extend(self._parse_rate_tables(soup))

        # Also check for markdown-style content
        if "SORA" in content or "%" in content:
            packages.extend(self._parse_markdown_rates(content))

        # Deduplicate by canonical key
        seen_keys = set()
        unique_packages = []
        for pkg in packages:
            if pkg.canonical_key not in seen_keys:
                seen_keys.add(pkg.canonical_key)
                unique_packages.append(pkg)

        logger.info(
            "hsbc_rates_extracted",
            packages_count=len(unique_packages),
        )

        return unique_packages

    def _parse_rate_tables(self, soup: BeautifulSoup) -> List[MortgageRatePackage]:
        """Parse rates from HTML tables"""
        packages = []

        # Find all tables
        tables = soup.find_all("table")

        for table in tables:
            # Detect context from surrounding headings
            property_type = self._detect_property_type_context(table)
            purpose = self._detect_purpose_context(table)

            rows = table.find_all("tr")

            for row in rows:
                cells = row.find_all(["td", "th"])
                if len(cells) < 2:
                    continue

                package_name = cells[0].get_text(strip=True)
                rate_text = cells[1].get_text(strip=True)

                # Skip header rows
                if any(keyword in package_name.lower() for keyword in ["package", "product", "rate", "tenure"]):
                    continue

                # Extract rate
                rate = self._extract_rate_from_text(rate_text)
                if not rate or not package_name or len(package_name) < 3:
                    continue

                # Determine rate type
                rate_type = self._determine_rate_type(rate_text)

                # Extract lock-in period
                lock_in = self._extract_lock_in(row, cells)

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

    def _parse_markdown_rates(self, markdown: str) -> List[MortgageRatePackage]:
        """Parse rates from markdown content"""
        packages = []
        lines = markdown.split("\n")

        current_property_type = PropertyType.PRIVATE
        current_purpose = LoanPurpose.PURCHASE
        current_section = None

        for line in lines:
            line_upper = line.upper()

            # Detect section headers
            if "HDB" in line_upper and ("FLAT" in line_upper or "LOAN" in line_upper):
                current_property_type = PropertyType.HDB
                current_section = "rates"
            elif "PRIVATE" in line_upper or "RESIDENTIAL" in line_upper:
                current_property_type = PropertyType.PRIVATE
                current_section = "rates"
            elif "EC" in line_upper or "EXECUTIVE CONDO" in line_upper:
                current_property_type = PropertyType.EC
                current_section = "rates"

            # Detect purpose
            if "REFINANC" in line_upper:
                current_purpose = LoanPurpose.REFINANCE
            elif "PURCHASE" in line_upper or "HOME LOAN" in line_upper:
                current_purpose = LoanPurpose.PURCHASE

            # Look for rate lines (markdown table format or plain text)
            if "|" in line and "%" in line:
                # Markdown table format
                parts = [p.strip() for p in line.split("|")]
                if len(parts) >= 2:
                    package_name = parts[0] or parts[1]
                    rate_text = next((p for p in parts if "%" in p), "")

                    if package_name and rate_text:
                        package = self._create_package_from_text(
                            package_name,
                            rate_text,
                            current_property_type,
                            current_purpose,
                        )
                        if package:
                            packages.append(package)

            elif "%" in line and any(keyword in line_upper for keyword in ["SORA", "FHR", "FIXED", "P.A"]):
                # Plain text format: "Package Name: X.XX%"
                match = re.match(r"^([^:]+):\s*(.+)", line)
                if match:
                    package_name = match.group(1).strip()
                    rate_text = match.group(2).strip()

                    package = self._create_package_from_text(
                        package_name,
                        rate_text,
                        current_property_type,
                        current_purpose,
                    )
                    if package:
                        packages.append(package)

        return packages

    def _create_package_from_text(
        self,
        package_name: str,
        rate_text: str,
        property_type: PropertyType,
        purpose: LoanPurpose,
    ) -> Optional[MortgageRatePackage]:
        """Create package from extracted text"""
        # Extract rate
        rate = self._extract_rate_from_text(rate_text)
        if not rate:
            return None

        # Validate package name
        if not package_name or len(package_name) < 3:
            return None

        # Skip obvious non-package names
        if any(keyword in package_name.lower() for keyword in ["package", "product", "rate", "note", "remark"]):
            return None

        # Determine rate type
        rate_type = self._determine_rate_type(rate_text)

        # Extract lock-in
        lock_in = 24  # Default
        lock_in_match = re.search(r"(\d+)\s*(?:year|yr|month|mth)", rate_text, re.IGNORECASE)
        if lock_in_match:
            duration = int(lock_in_match.group(1))
            # Convert to months if needed
            if "year" in rate_text.lower() or "yr" in rate_text.lower():
                lock_in = duration * 12
            else:
                lock_in = duration

        # Create rate breakdown
        rate_breakdown = self._create_rate_breakdown(rate_text, rate, rate_type)

        # Create package
        return self._create_package(
            package_name=package_name,
            rate_breakdown=rate_breakdown,
            property_types=[property_type],
            purposes=[purpose],
            lock_in_months=lock_in,
        )

    def _detect_property_type_context(self, element) -> PropertyType:
        """Detect property type from element and surrounding context"""
        # Check element text
        text = element.get_text().upper()

        if "HDB" in text:
            return PropertyType.HDB
        elif "EC" in text or "EXECUTIVE CONDO" in text:
            return PropertyType.EC

        # Check previous siblings (headings)
        for sibling in element.find_previous_siblings():
            if sibling.name in ["h1", "h2", "h3", "h4", "h5", "h6"]:
                heading_text = sibling.get_text().upper()
                if "HDB" in heading_text:
                    return PropertyType.HDB
                elif "EC" in heading_text or "EXECUTIVE" in heading_text:
                    return PropertyType.EC
                elif "PRIVATE" in heading_text:
                    return PropertyType.PRIVATE
                break

        return PropertyType.PRIVATE  # Default

    def _detect_purpose_context(self, element) -> LoanPurpose:
        """Detect loan purpose from element and surrounding context"""
        text = element.get_text().upper()

        if "REFINANC" in text:
            return LoanPurpose.REFINANCE

        # Check previous headings
        for sibling in element.find_previous_siblings():
            if sibling.name in ["h1", "h2", "h3", "h4", "h5", "h6"]:
                heading_text = sibling.get_text().upper()
                if "REFINANC" in heading_text:
                    return LoanPurpose.REFINANCE
                elif "PURCHASE" in heading_text or "HOME LOAN" in heading_text:
                    return LoanPurpose.PURCHASE
                break

        return LoanPurpose.PURCHASE  # Default

    def _extract_lock_in(self, row, cells: List) -> int:
        """Extract lock-in period from row"""
        # Check all cells for lock-in information
        for cell in cells:
            text = cell.get_text(strip=True)
            match = re.search(r"(\d+)\s*(?:year|yr|month|mth)", text, re.IGNORECASE)
            if match:
                duration = int(match.group(1))
                # Convert to months
                if "year" in text.lower() or "yr" in text.lower():
                    return duration * 12
                else:
                    return duration

        return 24  # Default 24 months

    def _determine_rate_type(self, rate_text: str) -> RateType:
        """Determine rate type from rate text"""
        rate_text_upper = rate_text.upper()

        if "SORA" in rate_text_upper:
            if "3M" in rate_text_upper or "3-M" in rate_text_upper:
                return RateType.SORA_3M
            elif "6M" in rate_text_upper or "6-M" in rate_text_upper:
                return RateType.SORA_6M
            elif "1M" in rate_text_upper or "1-M" in rate_text_upper:
                return RateType.SORA_1M
            else:
                return RateType.SORA_3M  # Default

        elif "FHR" in rate_text_upper:
            return RateType.FHR

        elif "BOARD" in rate_text_upper:
            return RateType.BOARD_RATE

        elif "FIXED" in rate_text_upper:
            return RateType.FIXED

        else:
            return RateType.FIXED  # Default

    def _create_rate_breakdown(
        self,
        rate_text: str,
        total_rate: float,
        rate_type: RateType
    ) -> List[RateBreakdown]:
        """Create rate breakdown from rate text"""

        # Check for multi-year rates first
        multi_year = self._parse_multi_year_rates(rate_text)
        if multi_year:
            return multi_year

        # Parse SORA + spread format
        if "SORA" in rate_text.upper():
            spread_match = re.search(r"[+\-]\s*([\d.]+)\s*%", rate_text)
            spread = float(spread_match.group(1)) if spread_match else 0.0

            # Approximate SORA base
            sora_base = total_rate - spread

            return [
                RateBreakdown(
                    year_start=1,
                    year_end=None,
                    rate_percent=total_rate,
                    rate_type=rate_type,
                    base_rate=sora_base,
                    spread=spread,
                )
            ]

        # Simple fixed rate
        return [
            RateBreakdown(
                year_start=1,
                year_end=None,
                rate_percent=total_rate,
                rate_type=rate_type,
            )
        ]

    def _parse_multi_year_rates(self, rate_text: str) -> Optional[List[RateBreakdown]]:
        """Parse multi-year rate breakdown if present"""
        # Pattern: "X.X% Year Y" or "X.X% (Year Y-Z)"
        pattern = r"([\d.]+)%.*?(?:Year|Yr)\s*(\d+)(?:[-\s](?:Year|Yr\s*)?(\d+))?"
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
