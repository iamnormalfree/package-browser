#!/usr/bin/env python3
"""
Mortgage Rate Crawler CLI

Simple command-line interface for crawling Singapore bank mortgage rates.

Usage:
    python crawl.py                    # Crawl all banks
    python crawl.py --banks OCBC DBS   # Crawl specific banks
    python crawl.py --verify           # Verify scrapers
    python crawl.py --export-only      # Export existing data
    python crawl.py --cleanup          # Clean up old data
"""
import asyncio
import sys
from src.main import main

if __name__ == "__main__":
    try:
        asyncio.run(main())
    except KeyboardInterrupt:
        print("\nCrawl interrupted by user")
        sys.exit(1)
    except Exception as e:
        print(f"Error: {e}")
        sys.exit(1)
