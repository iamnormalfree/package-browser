#!/usr/bin/env python3
"""
Discover Real Bank URLs

Uses Firecrawl's map tool to discover actual available mortgage-related URLs
instead of guessing from outdated configs.
"""
import asyncio
import sys
from pathlib import Path
import json

# Add src to path
sys.path.insert(0, str(Path(__file__).parent))

from src.firecrawl import FirecrawlClient
from src.config import Config


async def discover_bank_urls(bank_name: str, base_url: str):
    """
    Discover all mortgage-related URLs for a bank.

    Args:
        bank_name: Bank name (e.g., "DBS", "OCBC")
        base_url: Base website URL
    """
    print("=" * 80)
    print(f"{bank_name} URL Discovery")
    print("=" * 80)
    print()

    config = Config()
    firecrawl = FirecrawlClient(api_key=config.firecrawl_api_key)

    print(f"Mapping website: {base_url}")
    print("This will discover all available pages...")
    print()

    try:
        # Use Firecrawl map to discover URLs
        response = firecrawl.map_url(
            url=base_url,
            search="mortgage OR home loan OR housing loan OR property loan",
            limit=50  # Limit to top 50 relevant pages
        )

        if not response.success:
            print(f"ERROR Mapping failed: {response.error}")
            return None

        links = response.links or []

        if not links:
            print("WARNING No links found")
            return None

        print(f"OK Found {len(links)} mortgage-related pages")
        print()
        print("=" * 80)
        print("DISCOVERED URLS:")
        print("=" * 80)

        # Categorize URLs
        pdfs = []
        rate_pages = []
        info_pages = []
        other_pages = []

        for link in links:
            url_lower = link.lower()

            # Categorize
            if '.pdf' in url_lower:
                pdfs.append(link)
            elif any(keyword in url_lower for keyword in ['rate', 'pricing', 'package', 'interest']):
                rate_pages.append(link)
            elif any(keyword in url_lower for keyword in ['refinanc', 'repric', 'purchase', 'new-']):
                info_pages.append(link)
            else:
                other_pages.append(link)

        # Display categorized
        if pdfs:
            print(f"\nPDF Documents ({len(pdfs)}):")
            for url in pdfs:
                print(f"  - {url}")

        if rate_pages:
            print(f"\nRate/Pricing Pages ({len(rate_pages)}):")
            for url in rate_pages:
                print(f"  - {url}")

        if info_pages:
            print(f"\nLoan Info Pages ({len(info_pages)}):")
            for url in info_pages:
                print(f"  - {url}")

        if other_pages:
            print(f"\nOther Pages ({len(other_pages)}):")
            for url in other_pages[:10]:  # Show first 10
                print(f"  - {url}")
            if len(other_pages) > 10:
                print(f"  ... and {len(other_pages) - 10} more")

        print()
        print("=" * 80)

        # Return structured data
        return {
            'bank': bank_name,
            'base_url': base_url,
            'discovered_at': str(Path(__file__).parent / 'timestamp'),
            'total_urls': len(links),
            'categories': {
                'pdfs': pdfs,
                'rate_pages': rate_pages,
                'info_pages': info_pages,
                'other_pages': other_pages
            }
        }

    except Exception as e:
        print(f"ERROR Discovery failed: {e}")
        import traceback
        traceback.print_exc()
        return None


async def main():
    """Discover URLs for all major banks"""

    banks = {
        'DBS': 'https://www.dbs.com.sg/personal/loans/home-loans',
        'OCBC': 'https://www.ocbc.com/personal-banking/loans',
        'UOB': 'https://www.uob.com.sg/personal/loans/home-loans',
        'HSBC': 'https://www.hsbc.com.sg/mortgages',
    }

    print("BANK URL DISCOVERY")
    print("Using Firecrawl map to find real available pages")
    print()

    all_results = {}

    for bank_name, base_url in banks.items():
        result = await discover_bank_urls(bank_name, base_url)
        if result:
            all_results[bank_name] = result
        print()

    # Save results
    output_file = Path("data/discovered_urls.json")
    output_file.parent.mkdir(parents=True, exist_ok=True)

    with open(output_file, 'w') as f:
        json.dump(all_results, f, indent=2)

    print("=" * 80)
    print("SUMMARY")
    print("=" * 80)
    for bank, result in all_results.items():
        print(f"{bank}: {result['total_urls']} URLs discovered")
        print(f"  PDFs: {len(result['categories']['pdfs'])}")
        print(f"  Rate pages: {len(result['categories']['rate_pages'])}")
        print(f"  Info pages: {len(result['categories']['info_pages'])}")
    print()
    print(f"Results saved to: {output_file}")
    print("=" * 80)


if __name__ == "__main__":
    try:
        asyncio.run(main())
    except KeyboardInterrupt:
        print("\nDiscovery interrupted by user")
        sys.exit(1)
