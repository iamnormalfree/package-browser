#!/usr/bin/env python3
"""Test ALL banks systematically to find which have rates"""
import asyncio
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).parent))

from src.firecrawl import FirecrawlClient
from src.config import Config
import json


async def test_bank(bank_name: str, url: str, firecrawl: FirecrawlClient):
    """Test if a bank URL has rate information"""
    print(f"\n{'=' * 80}")
    print(f"{bank_name} - Testing")
    print(f"{'=' * 80}")
    print(f"URL: {url}\n")

    try:
        response = firecrawl.scrape(
            url=url,
            formats=["markdown"],
            only_main_content=True,
        )

        if not response.success:
            print(f"FAIL: {response.error}")
            return {
                "bank": bank_name,
                "url": url,
                "status": "fail",
                "error": response.error,
                "has_rates": False
            }

        data = response.data or {}
        content = data.get("markdown") or ""

        # Analyze content for rate indicators
        indicators = {
            "percent_signs": content.count("%"),
            "sora_mentions": content.upper().count("SORA"),
            "fhr_mentions": content.upper().count("FHR"),
            "fixed_mentions": content.upper().count("FIXED"),
            "table_markers": content.count("|"),
            "year_mentions": content.upper().count("YEAR"),
        }

        # Count lines with percentages (likely rates)
        lines_with_rates = [
            line for line in content.split("\n")
            if "%" in line and any(kw in line.upper() for kw in ["SORA", "FHR", "YEAR", "P.A", "RATE", "FIXED"])
        ]

        # Heuristic: Has rates if multiple indicators present
        has_rates = (
            indicators["percent_signs"] > 5 and
            (indicators["sora_mentions"] > 0 or indicators["fhr_mentions"] > 0) and
            len(lines_with_rates) > 0
        )

        print(f"Content length: {len(content)} chars")
        print(f"\nRate Indicators:")
        for key, value in indicators.items():
            print(f"  {key}: {value}")

        print(f"\nLines with rate patterns: {len(lines_with_rates)}")

        if has_rates:
            print(f"\nSUCCESS: Likely has rates!")
            print(f"\nSample rate lines:")
            for i, line in enumerate(lines_with_rates[:5], 1):
                print(f"  {i}. {line.strip()[:100]}")
        else:
            print(f"\nNO RATES: Landing/marketing page")
            print(f"\nSample lines with %:")
            all_percent_lines = [line for line in content.split("\n") if "%" in line]
            for i, line in enumerate(all_percent_lines[:3], 1):
                print(f"  {i}. {line.strip()[:100]}")

        return {
            "bank": bank_name,
            "url": url,
            "status": "success",
            "has_rates": has_rates,
            "content_length": len(content),
            "indicators": indicators,
            "rate_lines_count": len(lines_with_rates),
            "sample_rate_lines": [line.strip() for line in lines_with_rates[:5]]
        }

    except Exception as e:
        print(f"ERROR: {e}")
        return {
            "bank": bank_name,
            "url": url,
            "status": "error",
            "error": str(e),
            "has_rates": False
        }


async def main():
    """Test all banks"""
    print("=" * 80)
    print("SYSTEMATIC BANK TESTING")
    print("=" * 80)
    print("Testing all configured banks to find which have rates...\n")

    config = Config()
    firecrawl = FirecrawlClient(api_key=config.firecrawl_api_key)

    # Load bank URLs from config file
    import json
    with open("config/bank_urls.json", "r") as f:
        bank_data = json.load(f)

    bank_configs = bank_data.get("banks", {})

    print(f"Found {len(bank_configs)} banks to test\n")

    results = []

    for bank_name, bank_config in bank_configs.items():
        url = bank_config.get("url")
        if not url:
            print(f"\n{bank_name}: No URL configured, skipping")
            continue

        result = await test_bank(bank_name, url, firecrawl)
        results.append(result)

        # Small delay to avoid rate limits
        await asyncio.sleep(3)

    # Summary
    print("\n\n" + "=" * 80)
    print("SUMMARY")
    print("=" * 80)

    banks_with_rates = [r for r in results if r.get("has_rates")]
    banks_without_rates = [r for r in results if not r.get("has_rates")]

    print(f"\n[+] Banks WITH rates: {len(banks_with_rates)}")
    for result in banks_with_rates:
        print(f"   - {result['bank']}: {result['rate_lines_count']} rate lines")
        print(f"     {result['url']}")

    print(f"\n[-] Banks WITHOUT rates: {len(banks_without_rates)}")
    for result in banks_without_rates:
        status = result.get('error', 'Landing page / No rates')
        print(f"   - {result['bank']}: {status}")
        print(f"     {result['url']}")

    # Save detailed results
    output_file = Path("data/bank_test_results.json")
    output_file.parent.mkdir(parents=True, exist_ok=True)

    with open(output_file, 'w') as f:
        json.dump(results, f, indent=2)

    print(f"\nDetailed results saved to: {output_file}")
    print("=" * 80)


if __name__ == "__main__":
    try:
        asyncio.run(main())
    except KeyboardInterrupt:
        print("\nTesting interrupted")
        sys.exit(1)
