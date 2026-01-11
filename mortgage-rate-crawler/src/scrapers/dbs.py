"""DBS Bank scraper for mortgage rates"""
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


class DBSScraper(BaseScraper):
    """
    DBS Bank mortgage rate scraper.

    DBS rates page structure:
    - PDF-based rate sheets (Firecrawl can extract)
    - Also has web tables with rate information
    - Clear package naming: "DBS FHR X Year", "3M SORA + X.XX%"
    """

    def extract_rates(self, content: str) -> List[MortgageRatePackage]:
        """
        Extract mortgage rates from DBS page content.

        Args:
            content: HTML, markdown, or PDF-extracted content

        Returns:
            List of MortgageRatePackage objects
        """
        packages = []

        # Try different parsing strategies
        if content.startswith("<"):
            # HTML content
            soup = self._parse_html(content)
            packages.extend(self._parse_html_tables(soup))
        else:
            # Markdown or PDF-extracted text
            packages.extend(self._parse_text_content(content))

        # Deduplicate
        seen_keys = set()
        unique_packages = []
        for pkg in packages:
            if pkg.canonical_key not in seen_keys:
                seen_keys.add(pkg.canonical_key)
                unique_packages.append(pkg)

        logger.info(
            "dbs_rates_extracted",
            packages_count=len(unique_packages),
        )

        return unique_packages

    def _parse_html_tables(self, soup: BeautifulSoup) -> List[MortgageRatePackage]:
        """Parse rates from HTML tables"""
        packages = []

        tables = soup.find_all("table")

        for table in tables:
            property_type = self._detect_property_type(table)
            purpose = self._detect_purpose(table)

            rows = table.find_all("tr")

            for row in rows:
                cells = row.find_all(["td", "th"])
                if len(cells) < 2:
                    continue

                package_name = cells[0].get_text(strip=True)
                rate_text = cells[1].get_text(strip=True)

                # Skip headers
                if any(kw in package_name.lower() for kw in ["package", "rate", "tenure", "product"]):
                    continue

                # Extract rate
                rate = self._extract_rate_from_text(rate_text)
                if not rate or not package_name or len(package_name) < 3:
                    continue

                # Parse package details
                package = self._create_package_from_details(
                    package_name,
                    rate_text,
                    rate,
                    property_type,
                    purpose,
                    cells,
                )

                if package:
                    packages.append(package)

        return packages

    def _parse_text_content(self, text: str) -> List[MortgageRatePackage]:
        """Parse rates from plain text or markdown content"""
        packages = []
        lines = text.split("\n")

        current_property_type = PropertyType.PRIVATE
        current_purpose = LoanPurpose.PURCHASE

        for i, line in enumerate(lines):
            line_upper = line.upper()

            # Detect property type sections
            if "HDB" in line_upper and ("FLAT" in line_upper or "LOAN" in line_upper):
                current_property_type = PropertyType.HDB
            elif "PRIVATE" in line_upper or "RESIDENTIAL" in line_upper:
                current_property_type = PropertyType.PRIVATE
            elif "EC" in line_upper:
                current_property_type = PropertyType.EC

            # Detect purpose
            if "REFINANC" in line_upper:
                current_purpose = LoanPurpose.REFINANCE
            elif "PURCHASE" in line_upper or "HOME LOAN" in line_upper:
                current_purpose = LoanPurpose.PURCHASE

            # Look for rate patterns
            # DBS format: "Package Name | Rate | Details"
            if "|" in line and "%" in line:
                parts = [p.strip() for p in line.split("|")]
                if len(parts) >= 2:
                    package_name = parts[0]
                    rate_text = parts[1]

                    rate = self._extract_rate_from_text(rate_text)
                    if rate and package_name and len(package_name) > 3:
                        package = self._create_package_from_details(
                            package_name,
                            rate_text,
                            rate,
                            current_property_type,
                            current_purpose,
                            parts,
                        )
                        if package:
                            packages.append(package)

            # DBS also uses format: "Package Name: X.XX% p.a."
            elif ":" in line and "%" in line and not line.startswith("#"):
                match = re.match(r"^([^:]+):\s*(.+)", line)
                if match:
                    package_name = match.group(1).strip()
                    rate_text = match.group(2).strip()

                    rate = self._extract_rate_from_text(rate_text)
                    if rate and package_name and len(package_name) > 3:
                        package = self._create_package_from_details(
                            package_name,
                            rate_text,
                            rate,
                            current_property_type,
                            current_purpose,
                            [],
                        )
                        if package:
                            packages.append(package)

        return packages

    def _create_package_from_details(
        self,
        package_name: str,
        rate_text: str,
        rate: float,
        property_type: PropertyType,
        purpose: LoanPurpose,
        additional_cells: List,
    ) -> Optional[MortgageRatePackage]:
        """Create package from extracted details"""

        # Skip invalid package names
        if any(kw in package_name.lower() for kw in ["package", "rate", "note", "remark", "effective"]):
            return None

        # Determine rate type
        rate_type = self._determine_rate_type(rate_text)

        # Extract lock-in period
        lock_in = self._extract_lock_in(package_name, rate_text, additional_cells)

        # Create rate breakdown
        rate_breakdown = self._create_rate_breakdown(
            package_name,
            rate_text,
            rate,
            rate_type,
        )

        # Create package
        return self._create_package(
            package_name=package_name,
            rate_breakdown=rate_breakdown,
            property_types=[property_type],
            purposes=[purpose],
            lock_in_months=lock_in,
        )

    def _detect_property_type(self, element) -> PropertyType:
        """Detect property type from element context"""
        text = element.get_text().upper()

        if "HDB" in text:
            return PropertyType.HDB
        elif "EC" in text or "EXECUTIVE CONDO" in text:
            return PropertyType.EC

        # Check surrounding headings
        for sibling in element.find_previous_siblings():
            if sibling.name in ["h1", "h2", "h3", "h4"]:
                heading = sibling.get_text().upper()
                if "HDB" in heading:
                    return PropertyType.HDB
                elif "EC" in heading:
                    return PropertyType.EC
                elif "PRIVATE" in heading:
                    return PropertyType.PRIVATE
                break

        return PropertyType.PRIVATE

    def _detect_purpose(self, element) -> LoanPurpose:
        """Detect loan purpose from element context"""
        text = element.get_text().upper()

        if "REFINANC" in text:
            return LoanPurpose.REFINANCE

        # Check headings
        for sibling in element.find_previous_siblings():
            if sibling.name in ["h1", "h2", "h3", "h4"]:
                heading = sibling.get_text().upper()
                if "REFINANC" in heading:
                    return LoanPurpose.REFINANCE
                elif "PURCHASE" in heading:
                    return LoanPurpose.PURCHASE
                break

        return LoanPurpose.PURCHASE

    def _determine_rate_type(self, text: str) -> RateType:
        """Determine rate type from text"""
        text_upper = text.upper()

        if "SORA" in text_upper:
            if "3M" in text_upper or "3-M" in text_upper or "3 M" in text_upper:
                return RateType.SORA_3M
            elif "6M" in text_upper or "6-M" in text_upper:
                return RateType.SORA_6M
            elif "1M" in text_upper or "1-M" in text_upper:
                return RateType.SORA_1M
            else:
                return RateType.SORA_3M

        elif "FHR" in text_upper or "FIXED HOME RATE" in text_upper:
            return RateType.FHR

        elif "BOARD" in text_upper:
            return RateType.BOARD_RATE

        elif "FIXED" in text_upper:
            return RateType.FIXED

        else:
            return RateType.FIXED

    def _extract_lock_in(
        self,
        package_name: str,
        rate_text: str,
        additional_cells: List
    ) -> int:
        """Extract lock-in period from various sources"""

        # Check package name (e.g., "DBS FHR 3 Year")
        match = re.search(r"(\d+)\s*(?:year|yr)", package_name, re.IGNORECASE)
        if match:
            return int(match.group(1)) * 12

        # Check rate text
        match = re.search(r"(\d+)\s*(?:year|yr|month|mth)", rate_text, re.IGNORECASE)
        if match:
            duration = int(match.group(1))
            if "year" in rate_text.lower() or "yr" in rate_text.lower():
                return duration * 12
            else:
                return duration

        # Check additional cells
        for cell in additional_cells:
            if isinstance(cell, str):
                text = cell
            else:
                text = cell.get_text(strip=True) if hasattr(cell, 'get_text') else str(cell)

            match = re.search(r"(\d+)\s*(?:year|yr|month|mth)", text, re.IGNORECASE)
            if match:
                duration = int(match.group(1))
                if "year" in text.lower() or "yr" in text.lower():
                    return duration * 12
                else:
                    return duration

        # Default based on rate type
        if "FHR" in package_name.upper():
            # DBS FHR packages typically have lock-in matching rate period
            # Default to 24 months
            return 24
        else:
            return 24

    def _create_rate_breakdown(
        self,
        package_name: str,
        rate_text: str,
        total_rate: float,
        rate_type: RateType,
    ) -> List[RateBreakdown]:
        """Create rate breakdown from package details"""

        # Check for multi-year rates
        multi_year = self._parse_multi_year_rates(package_name, rate_text)
        if multi_year:
            return multi_year

        # SORA-based rates
        if "SORA" in rate_text.upper():
            spread_match = re.search(r"[+\-]\s*([\d.]+)\s*%", rate_text)
            spread = float(spread_match.group(1)) if spread_match else 0.0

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

        # Fixed rate
        return [
            RateBreakdown(
                year_start=1,
                year_end=None,
                rate_percent=total_rate,
                rate_type=rate_type,
            )
        ]

    def _parse_multi_year_rates(
        self,
        package_name: str,
        rate_text: str
    ) -> Optional[List[RateBreakdown]]:
        """Parse multi-year rate structure if present"""

        combined_text = f"{package_name} {rate_text}"

        # Pattern: "X.XX% Year Y" or "X.XX% (Year Y-Z)"
        pattern = r"([\d.]+)%.*?(?:Year|Yr)\s*(\d+)(?:[-\s](?:Year|Yr\s*)?(\d+))?"
        matches = re.findall(pattern, combined_text, re.IGNORECASE)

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
