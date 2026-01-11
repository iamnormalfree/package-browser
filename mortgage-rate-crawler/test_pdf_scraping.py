#!/usr/bin/env python3
"""
Test PDF Rate Sheet Scraping

Tests whether bank PDFs contain actual rate information.
"""
import asyncio
import sys
from pathlib import Path

# Add src to path
sys.path.insert(0, str(Path(__file__).parent))

from src.firecrawl import FirecrawlClient
from src.config import Config


async def test_dbs_pdf():
    """Test DBS PDF rate sheet"""
    print("=" * 80)
    print("DBS PDF Rate Sheet Test")
    print("=" * 80)
    print()

    config = Config()
    firecrawl = FirecrawlClient(api_key=config.firecrawl_api_key)

    pdf_url = "https://www.dbs.com.sg/iwov-resources/pdf/loan/home-loan-rate-sheet.pdf"

    print(f"Fetching PDF: {pdf_url}")
    print("This may take 30-60 seconds...")
    print()

    try:
        response = firecrawl.scrape(
            url=pdf_url,
            formats=["markdown"],
            only_main_content=False,  # Keep all content for PDFs
        )

        if not response.success:
            print(f"ERROR Firecrawl failed: {response.error}")
            return False

        data = response.data or {}
        content = data.get("markdown") or ""

        if not content:
            print("ERROR No content extracted from PDF")
            return False

        print(f"OK PDF extracted: {len(content)} characters")
        print()
        print("=" * 80)
        print("CONTENT PREVIEW (First 2000 chars):")
        print("=" * 80)
        print(content[:2000])
        print()
        print("..." if len(content) > 2000 else "")
        print()
        print("=" * 80)
        print("CONTENT ANALYSIS:")
        print("=" * 80)

        # Check for rate indicators
        indicators = {
            "Percentage signs": content.count("%"),
            "SORA mentions": content.upper().count("SORA"),
            "FHR mentions": content.upper().count("FHR"),
            "Fixed rate mentions": content.upper().count("FIXED"),
            "Package mentions": content.upper().count("PACKAGE"),
            "Lock-in mentions": content.upper().count("LOCK"),
        }

        for indicator, count in indicators.items():
            print(f"  {indicator}: {count}")

        print()

        # Check if it looks like it has rates
        has_rates = (
            content.count("%") > 5 and  # Multiple percentage signs
            (content.upper().count("SORA") > 0 or content.upper().count("FHR") > 0)
        )

        if has_rates:
            print("OK PDF appears to contain rate information!")
            print()

            # Try to extract some sample rates
            print("Sample rate patterns found:")
            import re
            rate_patterns = re.findall(r"(\w+.*?)\s+(\d+\.\d+)%", content[:3000])
            for i, (name, rate) in enumerate(rate_patterns[:5], 1):
                print(f"  {i}. {name.strip()}: {rate}%")

        else:
            print("WARNING PDF may not contain detailed rates")

        print()
        print("=" * 80)

        return has_rates

    except Exception as e:
        print(f"ERROR Test failed: {e}")
        import traceback
        traceback.print_exc()
        return False


async def test_ocbc_pdf():
    """Test OCBC pricing guide PDF"""
    print()
    print("=" * 80)
    print("OCBC Pricing Guide PDF Test")
    print("=" * 80)
    print()

    config = Config()
    firecrawl = FirecrawlClient(api_key=config.firecrawl_api_key)

    pdf_url = "https://www.ocbc.com/iwov-resources/sg/ocbc/personal/pdf/loans/pricing-for-homeloans.pdf"

    print(f"Fetching PDF: {pdf_url}")
    print("This may take 30-60 seconds...")
    print()

    try:
        response = firecrawl.scrape(
            url=pdf_url,
            formats=["markdown"],
            only_main_content=False,
        )

        if not response.success:
            print(f"ERROR Firecrawl failed: {response.error}")
            return False

        data = response.data or {}
        content = data.get("markdown") or ""

        if not content:
            print("ERROR No content extracted from PDF")
            return False

        print(f"OK PDF extracted: {len(content)} characters")
        print()
        print("=" * 80)
        print("CONTENT PREVIEW (First 1500 chars):")
        print("=" * 80)
        print(content[:1500])
        print()
        print("..." if len(content) > 1500 else "")
        print()
        print("=" * 80)
        print("CONTENT ANALYSIS:")
        print("=" * 80)

        # Check for rate indicators
        indicators = {
            "Percentage signs": content.count("%"),
            "SORA mentions": content.upper().count("SORA"),
            "Package names": content.upper().count("PACKAGE"),
            "Contact us mentions": content.upper().count("CONTACT"),
            "Rate mentions": content.upper().count("RATE"),
        }

        for indicator, count in indicators.items():
            print(f"  {indicator}: {count}")

        print()

        # Check if it looks like it has rates
        has_rates = content.count("%") > 5 and "CONTACT" not in content.upper()[:500]

        if has_rates:
            print("OK PDF appears to contain rate information!")
        else:
            print("WARNING PDF likely contains package names only, not rates")

        print()
        print("=" * 80)

        return has_rates

    except Exception as e:
        print(f"ERROR Test failed: {e}")
        import traceback
        traceback.print_exc()
        return False


async def main():
    """Run all PDF tests"""
    print("TESTING BANK PDF RATE SHEETS")
    print()

    results = []

    # Test DBS
    result1 = await test_dbs_pdf()
    results.append(("DBS PDF", result1))

    # Test OCBC
    result2 = await test_ocbc_pdf()
    results.append(("OCBC PDF", result2))

    # Summary
    print()
    print("=" * 80)
    print("PDF TEST SUMMARY")
    print("=" * 80)
    for test_name, has_rates in results:
        status = "HAS RATES" if has_rates else "NO RATES / NAMES ONLY"
        print(f"  {test_name}: {status}")
    print("=" * 80)


if __name__ == "__main__":
    try:
        asyncio.run(main())
    except KeyboardInterrupt:
        print("\nTest interrupted by user")
        sys.exit(1)
