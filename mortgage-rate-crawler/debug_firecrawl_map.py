#!/usr/bin/env python3
"""Debug Firecrawl map response structure"""
import asyncio
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).parent))

from src.firecrawl import FirecrawlClient
from src.config import Config
import json


async def debug_map_response():
    """Debug what map actually returns"""
    config = Config()
    firecrawl = FirecrawlClient(api_key=config.firecrawl_api_key)

    print("Testing Firecrawl map on DBS...")
    print("=" * 80)

    response = firecrawl.map_url(
        url="https://www.dbs.com.sg",
        search="mortgage rate"
    )

    print(f"\nResponse success: {response.success}")
    print(f"Response error: {response.error}")
    print(f"\nResponse data type: {type(response.data)}")
    print(f"Response data keys: {response.data.keys() if response.data else 'None'}")
    print(f"\nFull response data:")
    print(json.dumps(response.data, indent=2) if response.data else "None")


if __name__ == "__main__":
    try:
        asyncio.run(debug_map_response())
    except KeyboardInterrupt:
        print("\nInterrupted")
        sys.exit(1)
