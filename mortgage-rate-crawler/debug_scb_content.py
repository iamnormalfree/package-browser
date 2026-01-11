#!/usr/bin/env python3
"""Debug SCB SORA page content to check if it has rates"""
import asyncio
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).parent))

from src.firecrawl import FirecrawlClient
from src.config import Config


async def debug_scb():
    """Check SCB SORA page content"""
    config = Config()
    firecrawl = FirecrawlClient(api_key=config.firecrawl_api_key)

    url = "https://www.sc.com/sg/borrow/mortgages/sora"

    response = firecrawl.scrape(
        url=url,
        formats=["markdown"],
        only_main_content=True,
    )

    data = response.data or {}
    content = data.get("markdown") or ""

    print("=" * 80)
    print("SCB SORA PAGE CONTENT")
    print("=" * 80)
    print(content)
    print("\n" + "=" * 80)

    # Show lines with %
    print("\nLINES WITH % SIGNS:")
    print("=" * 80)
    lines_with_percent = [line for line in content.split("\n") if "%" in line]
    for i, line in enumerate(lines_with_percent, 1):
        print(f"{i}. {line.strip()}")


if __name__ == "__main__":
    try:
        asyncio.run(debug_scb())
    except KeyboardInterrupt:
        print("\nInterrupted")
        sys.exit(1)
