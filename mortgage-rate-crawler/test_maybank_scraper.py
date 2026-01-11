#!/usr/bin/env python3
"""Test Maybank scraper"""
import asyncio
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).parent))

from src.scrapers.maybank_scraper import MaybankScraper
from src.firecrawl import FirecrawlClient
from src.config import Config


async def main():
    """Test Maybank scraper"""
    print("=" * 80)
    print("MAYBANK SCRAPER TEST")
    print("=" * 80)

    config = Config()
    firecrawl = FirecrawlClient(api_key=config.firecrawl_api_key)
    scraper = MaybankScraper(firecrawl_client=firecrawl)

    print(f"\nScraping: {scraper.url}\n")

    packages = await scraper.scrape()

    if not packages:
        print("ERROR: No packages extracted!")
        return

    print(f"\n{'=' * 80}")
    print(f"PACKAGES EXTRACTED: {len(packages)}")
    print(f"{'=' * 80}\n")

    for i, package in enumerate(packages, 1):
        print(f"Package {i}:")
        print(f"  Name: {package.package_name}")
        print(f"  Canonical Key: {package.canonical_key}")
        print(f"  Type: {package.package_type.value}")
        print(f"  Property Types: {', '.join(pt.value for pt in package.property_type)}")
        print(f"  Lock-in: {package.lock_in_months} months")
        print(f"\n  Rate Breakdown:")

        for rate in package.rate_breakdown:
            year_range = f"Year {rate.year_start}"
            if rate.year_end and rate.year_end != rate.year_start:
                year_range += f"-{rate.year_end}"
            elif not rate.year_end:
                year_range = f"Year {rate.year_start}+"

            if rate.spread:
                print(f"    {year_range}: {rate.rate_type.value} + {rate.spread:.2f}%")
            else:
                print(f"    {year_range}: {rate.rate_percent:.2f}% ({rate.rate_type.value})")

        print()

    print("=" * 80)
    print("TEST COMPLETE")
    print("=" * 80)


if __name__ == "__main__":
    try:
        asyncio.run(main())
    except KeyboardInterrupt:
        print("\nTest interrupted")
        sys.exit(1)
