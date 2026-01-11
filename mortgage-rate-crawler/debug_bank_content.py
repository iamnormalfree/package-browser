#!/usr/bin/env python3
"""Debug what content is actually on bank pages"""
import asyncio
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).parent))

from src.firecrawl import FirecrawlClient
from src.config import Config


async def debug_page(bank_name: str, url: str):
    """Debug what's on a bank page"""
    print(f"\n{'=' * 80}")
    print(f"{bank_name} Page Content Debug")
    print(f"{'=' * 80}\n")
    print(f"URL: {url}\n")

    config = Config()
    firecrawl = FirecrawlClient(api_key=config.firecrawl_api_key)

    try:
        response = firecrawl.scrape(
            url=url,
            formats=["markdown"],
            only_main_content=True,
        )

        if not response.success:
            print(f"ERROR: {response.error}")
            return

        data = response.data or {}
        content = data.get("markdown") or ""

        print(f"Content length: {len(content)} chars\n")
        print("=" * 80)
        print("CONTENT PREVIEW (first 2000 chars):")
        print("=" * 80)
        print(content[:2000])
        print("\n..." if len(content) > 2000 else "")
        print()

        # Search for rate indicators
        print("=" * 80)
        print("RATE INDICATORS:")
        print("=" * 80)

        indicators = {
            "Percentage signs (%)": content.count("%"),
            "SORA mentions": content.upper().count("SORA"),
            "FHR mentions": content.upper().count("FHR"),
            "Fixed mentions": content.upper().count("FIXED"),
            "Table markers (|)": content.count("|"),
            "Year mentions": content.upper().count("YEAR"),
        }

        for indicator, count in indicators.items():
            print(f"  {indicator}: {count}")

        # Show lines with percentages
        print("\n" + "=" * 80)
        print("LINES WITH PERCENTAGES:")
        print("=" * 80)
        lines_with_percent = [line for line in content.split("\n") if "%" in line]
        for i, line in enumerate(lines_with_percent[:10], 1):
            print(f"{i}. {line.strip()}")
        if len(lines_with_percent) > 10:
            print(f"... and {len(lines_with_percent) - 10} more")

    except Exception as e:
        print(f"ERROR: {e}")
        import traceback
        traceback.print_exc()


async def main():
    """Debug all banks"""
    banks = {
        "DBS": "https://www.dbs.com.sg/personal/loans/home-loans/default.page",
        "HSBC": "https://www.hsbc.com.sg/mortgages/products/home-loan/",
        "UOB": "https://www.uob.com.sg/personal/loans/home-loans/index.page",
    }

    for bank, url in banks.items():
        await debug_page(bank, url)
        print()


if __name__ == "__main__":
    try:
        asyncio.run(main())
    except KeyboardInterrupt:
        print("\nInterrupted")
        sys.exit(1)
