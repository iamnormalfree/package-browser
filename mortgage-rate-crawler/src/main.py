"""Main orchestrator for mortgage rate crawler"""
import asyncio
from typing import List, Dict, Any, Optional
from concurrent.futures import ThreadPoolExecutor
import structlog

from .config import Config
from .models import Bank
from .firecrawl import FirecrawlClient
from .storage import MortgageRateDatabase, JSONExporter
from .detector import ChangeDetector
from .scrapers import (
    OCBCScraper,
    OCBCScraperOrchestrator,
    HSBCScraper,
    DBSScraper,
)
from .scrapers.maybank_scraper import MaybankScraper
from .scrapers.scb_scraper import SCBScraper
from .utils.logging import setup_logging

logger = structlog.get_logger(__name__)


class MortgageRateCrawler:
    """
    Main orchestrator for crawling mortgage rates from banks.

    Coordinates:
    - Parallel crawling of multiple banks
    - Change detection between crawls
    - Database storage
    - JSON export for MCP
    """

    def __init__(self, config: Optional[Config] = None):
        """
        Initialize crawler.

        Args:
            config: Optional Config object (creates default if None)
        """
        self.config = config or Config()

        # Setup logging
        setup_logging(
            log_level=self.config.log_level,
            log_file=self.config.log_file,
            json_format=True,
        )

        # Initialize components
        self.firecrawl = FirecrawlClient(api_key=self.config.firecrawl_api_key)
        self.db = MortgageRateDatabase(db_path=self.config.database_path)
        self.exporter = JSONExporter(
            database=self.db,
            output_path=self.config.json_export_path,
        )
        self.change_detector = ChangeDetector(database=self.db)

        # Scraper registry
        self.scrapers = {
            Bank.OCBC: OCBCScraperOrchestrator,  # Multi-page orchestrator
            Bank.MAYBANK: MaybankScraper,        # Simple table scraper
            Bank.SCB: SCBScraper,                # Simple table scraper
            # Banks without public rates:
            # Bank.HSBC: HSBCScraper,            # No public rates
            # Bank.DBS: DBSScraper,              # No public rates
        }

        logger.info(
            "crawler_initialized",
            banks_available=list(self.scrapers.keys()),
            database=self.config.database_path,
        )

    async def crawl_all_banks(self) -> Dict[str, Any]:
        """
        Crawl all configured banks in parallel.

        Returns:
            Summary dict with statistics
        """
        logger.info("crawl_all_started")

        banks_to_crawl = list(self.scrapers.keys())

        # Use ThreadPoolExecutor for parallel execution
        with ThreadPoolExecutor(max_workers=self.config.max_workers) as executor:
            loop = asyncio.get_event_loop()
            tasks = [
                loop.run_in_executor(executor, self._crawl_bank_sync, bank)
                for bank in banks_to_crawl
            ]

            results = await asyncio.gather(*tasks, return_exceptions=True)

        # Process results
        summary = {
            "crawled_at": self.db.get_latest_snapshot(Bank.OCBC)["crawled_at"] if self.db.get_latest_snapshot(Bank.OCBC) else None,
            "banks_crawled": 0,
            "total_packages": 0,
            "total_changes": 0,
            "banks": {},
        }

        for bank, result in zip(banks_to_crawl, results):
            if isinstance(result, Exception):
                logger.error(
                    "bank_crawl_failed",
                    bank=bank.value,
                    error=str(result),
                )
                summary["banks"][bank.value] = {
                    "status": "failed",
                    "error": str(result),
                }
            else:
                summary["banks_crawled"] += 1
                summary["total_packages"] += result["packages_count"]
                summary["total_changes"] += result["changes_count"]
                summary["banks"][bank.value] = result

        # Export to JSON
        try:
            export_path = self.exporter.export_all_banks()
            comparison_path = self.exporter.export_comparison_view()
            summary["export_path"] = export_path
            summary["comparison_path"] = comparison_path
        except Exception as e:
            logger.error("export_failed", error=str(e))

        logger.info(
            "crawl_all_completed",
            banks_crawled=summary["banks_crawled"],
            total_packages=summary["total_packages"],
            total_changes=summary["total_changes"],
        )

        return summary

    def _crawl_bank_sync(self, bank: Bank) -> Dict[str, Any]:
        """
        Synchronous wrapper for crawling single bank (for ThreadPoolExecutor).

        Args:
            bank: Bank to crawl

        Returns:
            Crawl result summary
        """
        loop = asyncio.new_event_loop()
        asyncio.set_event_loop(loop)
        try:
            return loop.run_until_complete(self.crawl_bank(bank))
        finally:
            loop.close()

    async def crawl_bank(self, bank: Bank) -> Dict[str, Any]:
        """
        Crawl single bank.

        Args:
            bank: Bank to crawl

        Returns:
            Crawl result summary
        """
        logger.info("bank_crawl_started", bank=bank.value)

        try:
            # Get bank config
            bank_config = self.config.get_bank_config(bank.value)

            # Initialize scraper
            scraper_class = self.scrapers.get(bank)
            if not scraper_class:
                raise ValueError(f"No scraper available for {bank.value}")

            # Handle different scraper initialization patterns
            if scraper_class in (OCBCScraperOrchestrator, MaybankScraper, SCBScraper):
                # Simple scrapers only need firecrawl client
                scraper = scraper_class(firecrawl_client=self.firecrawl)
            else:
                # Legacy scrapers need full config
                scraper = scraper_class(
                    bank=bank,
                    config=bank_config,
                    firecrawl=self.firecrawl,
                    cache_dir=self.config.cache_dir,
                )

            # Scrape rates (handle different return types)
            if isinstance(scraper, OCBCScraperOrchestrator):
                result = await scraper.scrape_all()
                packages = result["packages"]  # Orchestrator returns dict with packages + auxiliary_info
                # TODO: Store auxiliary_info in database
            else:
                packages = await scraper.scrape()

            if not packages:
                logger.warning("no_packages_found", bank=bank.value)
                return {
                    "status": "success",
                    "packages_count": 0,
                    "changes_count": 0,
                    "changes": [],
                }

            # Detect changes
            changes = self.change_detector.detect_changes(bank, packages)

            # Save to database
            save_stats = self.db.save_packages(packages, deprecate_missing=True)

            # Save changes
            if changes:
                self.db.save_changes(changes, bank)

            # Create snapshot
            snapshot_hash = self.db.save_snapshot(bank, packages)

            # Generate change summary
            change_summary = self.change_detector.generate_change_summary(bank, changes)

            logger.info(
                "bank_crawl_completed",
                bank=bank.value,
                packages=len(packages),
                changes=len(changes),
                snapshot_hash=snapshot_hash[:8],
            )

            return {
                "status": "success",
                "packages_count": len(packages),
                "changes_count": len(changes),
                "changes": change_summary,
                "save_stats": save_stats,
                "snapshot_hash": snapshot_hash[:8],
            }

        except Exception as e:
            logger.error(
                "bank_crawl_error",
                bank=bank.value,
                error=str(e),
                exc_info=True,
            )
            raise

    async def verify_scraper(self, bank: Bank) -> bool:
        """
        Verify scraper can extract rates successfully.

        Args:
            bank: Bank to verify

        Returns:
            True if scraper works
        """
        logger.info("scraper_verification_started", bank=bank.value)

        try:
            result = await self.crawl_bank(bank)
            success = result["packages_count"] > 0

            logger.info(
                "scraper_verification_completed",
                bank=bank.value,
                success=success,
                packages_found=result["packages_count"],
            )

            return success

        except Exception as e:
            logger.error(
                "scraper_verification_failed",
                bank=bank.value,
                error=str(e),
            )
            return False

    def cleanup_old_data(self):
        """Clean up old historical data"""
        logger.info("cleanup_started")

        retention_days = self.config.settings.get("database", {}).get("retention_days", 90)
        self.db.cleanup_old_data(retention_days=retention_days)

        logger.info("cleanup_completed")

    def get_latest_rates(self, bank: Optional[Bank] = None) -> List:
        """
        Get latest active rates from database.

        Args:
            bank: Optional bank filter

        Returns:
            List of MortgageRatePackage objects
        """
        return self.db.get_active_packages(bank=bank)

    def close(self):
        """Close database connection"""
        if self.db:
            self.db.close()
            logger.info("crawler_closed")

    def __enter__(self):
        """Context manager entry"""
        return self

    def __exit__(self, exc_type, exc_val, exc_tb):
        """Context manager exit"""
        self.close()


async def main():
    """Main entry point for CLI usage"""
    import sys
    import argparse

    parser = argparse.ArgumentParser(
        description="Mortgage rate crawler for Singapore banks"
    )
    parser.add_argument(
        "--banks",
        nargs="+",
        choices=["OCBC", "MAYBANK", "SCB"],
        help="Specific banks to crawl (default: all)",
    )
    parser.add_argument(
        "--verify",
        action="store_true",
        help="Verify scrapers without saving data",
    )
    parser.add_argument(
        "--cleanup",
        action="store_true",
        help="Clean up old historical data",
    )
    parser.add_argument(
        "--export-only",
        action="store_true",
        help="Export existing data without crawling",
    )

    args = parser.parse_args()

    # Initialize crawler
    with MortgageRateCrawler() as crawler:
        if args.cleanup:
            crawler.cleanup_old_data()
            return

        if args.export_only:
            export_path = crawler.exporter.export_all_banks()
            comparison_path = crawler.exporter.export_comparison_view()
            print(f"Exported to: {export_path}")
            print(f"Comparison view: {comparison_path}")
            return

        if args.verify:
            # Verify scrapers
            banks_to_verify = [Bank[b] for b in args.banks] if args.banks else list(crawler.scrapers.keys())

            for bank in banks_to_verify:
                success = await crawler.verify_scraper(bank)
                print(f"{bank.value}: {'[PASS]' if success else '[FAIL]'}")

            return

        # Crawl banks
        if args.banks:
            # Crawl specific banks
            for bank_name in args.banks:
                bank = Bank[bank_name]
                result = await crawler.crawl_bank(bank)
                print(f"{bank.value}: {result['packages_count']} packages, {result['changes_count']} changes")
        else:
            # Crawl all banks
            summary = await crawler.crawl_all_banks()
            print(f"\nCrawl Summary:")
            print(f"Banks crawled: {summary['banks_crawled']}")
            print(f"Total packages: {summary['total_packages']}")
            print(f"Total changes: {summary['total_changes']}")
            if "export_path" in summary:
                print(f"Exported to: {summary['export_path']}")


if __name__ == "__main__":
    asyncio.run(main())
