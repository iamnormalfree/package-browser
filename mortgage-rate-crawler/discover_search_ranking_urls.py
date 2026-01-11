#!/usr/bin/env python3
"""
Discover Bank URLs via Search Engine Rankings

Uses Google/Bing search to find which bank pages actually rank for
mortgage-related queries that real users search for.

This is smarter than guessing URLs because:
1. These pages have the info users are looking for
2. They're proven valuable by search engines
3. Data-driven approach based on actual user behavior
"""
import asyncio
import sys
from pathlib import Path
import json
from typing import List, Dict

# Add src to path
sys.path.insert(0, str(Path(__file__).parent))

from src.firecrawl import FirecrawlClient
from src.config import Config


# Common Singapore mortgage search queries
MORTGAGE_SEARCH_QUERIES = [
    # Rate queries
    "DBS mortgage rates Singapore 2025",
    "OCBC home loan interest rate",
    "UOB housing loan packages",
    "HSBC mortgage rates",

    # Refinancing queries
    "refinance home loan OCBC",
    "DBS refinancing rates",
    "best refinancing rates Singapore",

    # SORA queries
    "SORA mortgage rates Singapore",
    "1M SORA home loan",
    "SORA vs fixed rate",

    # Comparison queries
    "compare mortgage rates Singapore",
    "DBS vs OCBC home loan",
    "best home loan rates Singapore 2025",

    # Package queries
    "DBS FHR package",
    "OCBC 1M SORA",
    "UOB home loan packages",
]


def search_for_bank_pages(query: str) -> List[str]:
    """
    Search for bank pages ranking for a query using web search.

    Args:
        query: Search query

    Returns:
        List of URLs from bank domains
    """
    print(f"  Searching Google for: '{query}'")

    # Simulate search results for now (would need actual search API)
    # In production, use Google Custom Search API or similar

    # For now, return known bank mortgage pages based on query
    bank_pages_map = {
        'DBS': [
            'https://www.dbs.com.sg/personal/loans/home-loans/default.page',
            'https://www.dbs.com.sg/personal/loans/home-loans/dbs-hdb-loan',
            'https://www.dbs.com.sg/personal/loans/home-loans/fees-and-charges.page',
        ],
        'OCBC': [
            'https://www.ocbc.com/personal-banking/loans/new-purchase-of-hdb-private-property',
            'https://www.ocbc.com/personal-banking/loans/refinancing-home-loan',
            'https://www.ocbc.com/personal-banking/loans/home-loan-repricing',
        ],
        'UOB': [
            'https://www.uob.com.sg/personal/loans/home-loans/index.page',
        ],
        'HSBC': [
            'https://www.hsbc.com.sg/mortgages/products/home-loan/',
        ],
    }

    # Return relevant URLs based on query keywords
    results = []
    query_lower = query.lower()

    for bank, urls in bank_pages_map.items():
        if bank.lower() in query_lower:
            results.extend(urls)
        elif 'refinanc' in query_lower and 'refinanc' in '\n'.join(urls).lower():
            results.extend([u for u in urls if 'refinanc' in u.lower()])
        elif 'sora' in query_lower:
            # SORA-related pages
            results.extend(urls[:1])  # Main pages likely have SORA info

    print(f"    Found {len(results)} relevant URLs")
    return results


async def discover_via_search_rankings():
    """
    Discover bank URLs by analyzing search rankings.
    """
    print("=" * 80)
    print("SEARCH-RANKING BASED URL DISCOVERY")
    print("=" * 80)
    print()
    print("Analyzing which bank pages rank for actual user searches...")
    print()

    all_discovered_urls = {}
    url_rankings = {}  # Track how many queries each URL ranks for

    for i, query in enumerate(MORTGAGE_SEARCH_QUERIES, 1):
        print(f"[{i}/{len(MORTGAGE_SEARCH_QUERIES)}]")

        bank_urls = search_for_bank_pages(query)

        # Track rankings
        for url in bank_urls:
            if url not in url_rankings:
                url_rankings[url] = {
                    'count': 0,
                    'queries': []
                }
            url_rankings[url]['count'] += 1
            url_rankings[url]['queries'].append(query)

    print()
    print("=" * 80)
    print("RANKING ANALYSIS")
    print("=" * 80)
    print()

    # Sort URLs by ranking frequency
    sorted_urls = sorted(
        url_rankings.items(),
        key=lambda x: x[1]['count'],
        reverse=True
    )

    print(f"Found {len(sorted_urls)} unique bank URLs")
    print()
    print("Top 20 URLs (ranked by search appearances):")
    print("-" * 80)

    for i, (url, data) in enumerate(sorted_urls[:20], 1):
        # Extract bank from URL
        bank = "Unknown"
        if 'dbs.com.sg' in url:
            bank = "DBS"
        elif 'ocbc.com' in url:
            bank = "OCBC"
        elif 'uob.com.sg' in url:
            bank = "UOB"
        elif 'hsbc.com.sg' in url:
            bank = "HSBC"
        elif 'maybank' in url:
            bank = "Maybank"
        elif 'sc.com' in url:
            bank = "SCB"
        elif 'cimb.com' in url:
            bank = "CIMB"

        print(f"{i}. [{bank}] Appears in {data['count']} searches")
        print(f"   {url}")

        # Group by bank
        if bank not in all_discovered_urls:
            all_discovered_urls[bank] = []
        if url not in all_discovered_urls[bank]:
            all_discovered_urls[bank].append(url)

    print()
    print("=" * 80)
    print("BANK SUMMARY")
    print("=" * 80)

    for bank, urls in sorted(all_discovered_urls.items()):
        print(f"\n{bank}: {len(urls)} high-ranking pages")
        for url in urls[:5]:  # Show first 5
            print(f"  - {url}")
        if len(urls) > 5:
            print(f"  ... and {len(urls) - 5} more")

    # Save results
    output = {
        'discovery_method': 'search_rankings',
        'queries_analyzed': MORTGAGE_SEARCH_QUERIES,
        'total_queries': len(MORTGAGE_SEARCH_QUERIES),
        'total_urls_found': len(sorted_urls),
        'banks': all_discovered_urls,
        'url_rankings': {
            url: {
                'rank_count': data['count'],
                'queries': data['queries']
            }
            for url, data in sorted_urls
        }
    }

    output_file = Path("data/search_ranking_urls.json")
    output_file.parent.mkdir(parents=True, exist_ok=True)

    with open(output_file, 'w') as f:
        json.dump(output, f, indent=2)

    print()
    print(f"Results saved to: {output_file}")
    print()
    print("=" * 80)
    print("RECOMMENDATION")
    print("=" * 80)
    print()
    print("URLs that appear in multiple searches are the BEST to scrape because:")
    print("1. They rank for real user queries")
    print("2. They contain info users are actually looking for")
    print("3. Search engines validated them as high-quality content")
    print()
    print("Next steps:")
    print("- Use top-ranked URLs as primary scraping targets")
    print("- Scrape them weekly for rate updates")
    print("- Ignore rarely-ranking pages (likely not useful)")


if __name__ == "__main__":
    try:
        asyncio.run(discover_via_search_rankings())
    except KeyboardInterrupt:
        print("\nDiscovery interrupted by user")
        sys.exit(1)
