#!/usr/bin/env python3
"""Discover deep rate URLs using Firecrawl map for all banks"""
import asyncio
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).parent))

from src.firecrawl import FirecrawlClient
from src.config import Config
import json


async def discover_bank_urls(bank_name: str, base_url: str, firecrawl: FirecrawlClient):
    """Map a bank's website to find rate pages"""
    print(f"\n{'=' * 80}")
    print(f"{bank_name} - Discovering URLs")
    print(f"{'=' * 80}")
    print(f"Base URL: {base_url}\n")

    try:
        # Extract domain for mapping
        from urllib.parse import urlparse
        domain = f"{urlparse(base_url).scheme}://{urlparse(base_url).netloc}"

        print(f"Mapping domain: {domain}")

        response = firecrawl.map_url(
            url=domain,
            search="mortgage rate SORA package"  # Search for relevant pages
        )

        if not response.success:
            print(f"FAIL: {response.error}")
            return {
                "bank": bank_name,
                "base_url": base_url,
                "domain": domain,
                "status": "fail",
                "error": response.error,
                "urls_found": []
            }

        urls = response.links or []

        # Filter for likely rate pages
        rate_keywords = ["rate", "package", "loan", "mortgage", "sora", "pricing", "comparison"]

        rate_urls = [
            url for url in urls
            if any(keyword in url.lower() for keyword in rate_keywords)
        ]

        print(f"Total URLs found: {len(urls)}")
        print(f"Rate-related URLs: {len(rate_urls)}")

        if rate_urls:
            print(f"\nTop rate-related URLs:")
            for i, url in enumerate(rate_urls[:10], 1):
                print(f"  {i}. {url}")
        else:
            print("\nNo rate-related URLs found")
            print("Sample URLs found:")
            for i, url in enumerate(urls[:5], 1):
                print(f"  {i}. {url}")

        return {
            "bank": bank_name,
            "base_url": base_url,
            "domain": domain,
            "status": "success",
            "total_urls": len(urls),
            "rate_urls_count": len(rate_urls),
            "rate_urls": rate_urls,
            "sample_urls": urls[:10]
        }

    except Exception as e:
        print(f"ERROR: {e}")
        import traceback
        traceback.print_exc()
        return {
            "bank": bank_name,
            "base_url": base_url,
            "status": "error",
            "error": str(e),
            "urls_found": []
        }


async def main():
    """Discover deep URLs for all banks"""
    print("=" * 80)
    print("DEEP URL DISCOVERY - Finding Rate Pages")
    print("=" * 80)
    print("Using Firecrawl map to discover rate comparison pages...\n")

    config = Config()
    firecrawl = FirecrawlClient(api_key=config.firecrawl_api_key)

    # Load banks that showed no rates
    banks_to_search = {
        "DBS": "https://www.dbs.com.sg/personal/loans/home-loans/default.page",
        "HSBC": "https://www.hsbc.com.sg/mortgages/products/home-loan/",
        "SCB": "https://www.sc.com/sg/mortgages/",
        "Maybank": "https://www.maybank2u.com.sg/en/personal/loans/home-loan.page",
        "CIMB": "https://www.cimb.com.sg/en/personal/products/banking/loans/home-loan.html",
    }

    results = []

    for bank_name, url in banks_to_search.items():
        result = await discover_bank_urls(bank_name, url, firecrawl)
        results.append(result)

        # Delay to avoid rate limits
        await asyncio.sleep(3)

    # Summary
    print("\n\n" + "=" * 80)
    print("DISCOVERY SUMMARY")
    print("=" * 80)

    banks_with_rate_urls = [r for r in results if r.get("rate_urls_count", 0) > 0]
    banks_without_rate_urls = [r for r in results if r.get("rate_urls_count", 0) == 0]

    print(f"\n[+] Banks with rate URLs found: {len(banks_with_rate_urls)}")
    for result in banks_with_rate_urls:
        print(f"   - {result['bank']}: {result['rate_urls_count']} URLs")
        print(f"     Top URL: {result['rate_urls'][0] if result['rate_urls'] else 'N/A'}")

    print(f"\n[-] Banks with NO rate URLs: {len(banks_without_rate_urls)}")
    for result in banks_without_rate_urls:
        status = result.get('error', 'No rate pages found')
        print(f"   - {result['bank']}: {status}")

    # Save detailed results
    output_file = Path("data/deep_url_discovery.json")
    output_file.parent.mkdir(parents=True, exist_ok=True)

    with open(output_file, 'w') as f:
        json.dump(results, f, indent=2)

    print(f"\nDetailed results saved to: {output_file}")
    print("=" * 80)


if __name__ == "__main__":
    try:
        asyncio.run(main())
    except KeyboardInterrupt:
        print("\nDiscovery interrupted")
        sys.exit(1)
