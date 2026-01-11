"""OCBC Scraper Orchestrator - Coordinates multiple page scraping"""
import asyncio
from typing import List, Dict, Any, Optional
from datetime import datetime
import structlog

from .ocbc import OCBCScraper
from .pdf_parser import PDFAuxiliaryParser
from ..models import Bank, MortgageRatePackage, BankAuxiliaryInfo, LoanPurpose, PropertyType
from ..firecrawl import FirecrawlClient

logger = structlog.get_logger(__name__)


class OCBCScraperOrchestrator:
    """
    Orchestrates multiple OCBC scrapers for comprehensive rate extraction.

    Scrapes from multiple sources:
    1. Main landing page (new purchase + refinance)
    2. Refinancing-specific page
    3. Repricing page (existing customers)

    Deduplicates results by canonical key and returns unique packages.
    """

    def __init__(self, firecrawl_client: FirecrawlClient):
        """
        Initialize OCBC orchestrator.

        Args:
            firecrawl_client: Firecrawl API client
        """
        self.firecrawl = firecrawl_client
        self.bank = Bank.OCBC
        self.bank_full_name = "Oversea-Chinese Banking Corporation"

        # Define URLs to scrape
        self.urls = {
            "main": "https://www.ocbc.com/personal-banking/loans/new-purchase-of-hdb-private-property",
            "refinancing": "https://www.ocbc.com/personal-banking/loans/refinancing-home-loan",
            "repricing": "https://www.ocbc.com/personal-banking/loans/home-loan-repricing",
        }

        # PDF URLs for auxiliary information
        self.pdf_urls = {
            "pricing_guide": "https://www.ocbc.com/iwov-resources/sg/ocbc/personal/pdf/loans/pricing-for-homeloans.pdf",
        }

        # Initialize PDF parser
        self.pdf_parser = PDFAuxiliaryParser(bank=self.bank)

        logger.info(
            "ocbc_orchestrator_initialized",
            rate_urls_count=len(self.urls),
            pdf_urls_count=len(self.pdf_urls),
            urls=list(self.urls.keys())
        )

    async def scrape_all(self) -> Dict[str, Any]:
        """
        Scrape all OCBC rate sources and PDFs in parallel.

        Returns:
            Dict with 'packages' and 'auxiliary_info'
        """
        logger.info(
            "ocbc_orchestrator_started",
            rate_sources=list(self.urls.keys()),
            pdf_sources=list(self.pdf_urls.keys())
        )

        # Create scrapers for each URL
        scrapers = {}
        for source_name, url in self.urls.items():
            config = {
                "url": url,
                "bank_full_name": self.bank_full_name,
                "firecrawl_tool": "scrape",
                "wait_for_ms": 0,
            }
            scrapers[source_name] = OCBCScraper(
                bank=self.bank,
                config=config,
                firecrawl=self.firecrawl,
            )

        # Scrape all sources in parallel
        results = await asyncio.gather(
            scrapers["main"].scrape(),
            scrapers["refinancing"].scrape(),
            scrapers["repricing"].scrape(),
            return_exceptions=True
        )

        # Collect packages from successful scrapes
        all_packages = []
        for source_name, result in zip(self.urls.keys(), results):
            if isinstance(result, Exception):
                logger.warning(
                    "source_scrape_failed",
                    source=source_name,
                    error=str(result)
                )
                continue

            if result:
                logger.info(
                    "source_scrape_success",
                    source=source_name,
                    packages_count=len(result)
                )
                all_packages.extend(result)

        # Deduplicate by canonical key (keep latest)
        unique_packages = self._deduplicate_packages(all_packages)

        # Scrape PDFs for auxiliary info
        auxiliary_info = await self._scrape_pdfs()

        logger.info(
            "ocbc_orchestrator_completed",
            total_scraped=len(all_packages),
            unique_packages=len(unique_packages),
            auxiliary_info_extracted=auxiliary_info is not None
        )

        return {
            "packages": unique_packages,
            "auxiliary_info": auxiliary_info
        }

    def _deduplicate_packages(
        self,
        packages: List[MortgageRatePackage]
    ) -> List[MortgageRatePackage]:
        """
        Remove duplicate packages based on canonical key.
        Keeps the package with the most recent crawled_at timestamp.

        Args:
            packages: List of packages to deduplicate

        Returns:
            List of unique packages
        """
        seen = {}

        for pkg in packages:
            key = pkg.canonical_key

            # Keep the package with latest timestamp or first seen
            if key not in seen:
                seen[key] = pkg
            elif pkg.crawled_at > seen[key].crawled_at:
                seen[key] = pkg

        unique = list(seen.values())

        if len(unique) < len(packages):
            logger.info(
                "packages_deduplicated",
                original_count=len(packages),
                unique_count=len(unique),
                duplicates_removed=len(packages) - len(unique)
            )

        return unique

    async def _scrape_pdfs(self) -> Optional[BankAuxiliaryInfo]:
        """
        Scrape PDFs for auxiliary information (fees, terms).

        Returns:
            BankAuxiliaryInfo or None if scraping fails
        """
        logger.info("scraping_pdfs", pdf_count=len(self.pdf_urls))

        try:
            # Scrape pricing guide PDF
            pdf_url = self.pdf_urls.get("pricing_guide")
            if not pdf_url:
                return None

            response = self.firecrawl.scrape(
                url=pdf_url,
                formats=["markdown"],
                only_main_content=False,  # Keep all content for PDFs
            )

            if not response.success:
                logger.warning("pdf_scrape_failed", url=pdf_url, error=response.error)
                return None

            data = response.data or {}
            content = data.get("markdown") or ""

            if not content:
                logger.warning("pdf_no_content", url=pdf_url)
                return None

            # Parse PDF content for fees
            auxiliary_info = self.pdf_parser.parse_ocbc_pricing_pdf(content, pdf_url)

            logger.info(
                "pdf_scraped_success",
                url=pdf_url,
                fees_extracted=sum([
                    auxiliary_info.tenure_change_fee is not None,
                    auxiliary_info.cashier_order_fee is not None,
                    auxiliary_info.redemption_statement_fee is not None,
                    auxiliary_info.cpf_processing_fee is not None,
                    auxiliary_info.late_payment_fee is not None,
                ])
            )

            return auxiliary_info

        except Exception as e:
            logger.error("pdf_scrape_error", error=str(e))
            return None


class OCBCRefinancingScraper(OCBCScraper):
    """
    Specialized scraper for OCBC refinancing page.

    Overrides purpose detection to default to REFINANCE.
    """

    def _parse_markdown(self, markdown: str) -> List[MortgageRatePackage]:
        """Parse rates with refinancing context"""
        # Call parent parser
        packages = super()._parse_markdown(markdown)

        # Override purpose to REFINANCE for all packages from this page
        for pkg in packages:
            if LoanPurpose.PURCHASE in pkg.purpose:
                # Replace PURCHASE with REFINANCE
                pkg.purpose = [p for p in pkg.purpose if p != LoanPurpose.PURCHASE]
                if LoanPurpose.REFINANCE not in pkg.purpose:
                    pkg.purpose.append(LoanPurpose.REFINANCE)

        return packages


class OCBCRepricingScraper(OCBCScraper):
    """
    Specialized scraper for OCBC repricing page.

    Repricing is similar to refinancing but for existing OCBC customers.
    """

    def _parse_markdown(self, markdown: str) -> List[MortgageRatePackage]:
        """Parse rates with repricing context"""
        # Call parent parser
        packages = super()._parse_markdown(markdown)

        # Mark as refinancing (repricing is a form of refinancing)
        for pkg in packages:
            if LoanPurpose.REFINANCE not in pkg.purpose:
                pkg.purpose.append(LoanPurpose.REFINANCE)

            # Add note about repricing in package name
            if "Repricing" not in pkg.package_name:
                pkg.package_name = f"{pkg.package_name} (Repricing)"

        return packages
