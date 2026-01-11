#!/usr/bin/env python3
"""
Test OCBC Orchestrator - Multi-page scraping verification

This script tests the complete OCBC multi-page scraper orchestrator.
"""
import asyncio
import sys
from pathlib import Path

# Add src to path
sys.path.insert(0, str(Path(__file__).parent))

from src.firecrawl import FirecrawlClient
from src.scrapers import OCBCScraperOrchestrator
from src.storage.database import MortgageRateDatabase
from src.models import Bank
from src.config import Config


async def test_ocbc_orchestrator():
    """Test OCBC orchestrator scraping"""
    print("=" * 80)
    print("OCBC Multi-Page Scraper Test")
    print("=" * 80)
    print()

    # Initialize components
    print("Initializing...")
    config = Config()
    firecrawl = FirecrawlClient(api_key=config.firecrawl_api_key)
    db = MortgageRateDatabase(db_path=config.database_path)

    try:
        # Create orchestrator
        print("Creating OCBC orchestrator...")
        orchestrator = OCBCScraperOrchestrator(firecrawl_client=firecrawl)
        print(f"OK URLs to scrape: {list(orchestrator.urls.keys())}")
        print()

        # Scrape all pages
        print("Scraping all OCBC pages and PDFs...")
        print("-" * 80)
        result = await orchestrator.scrape_all()
        print("-" * 80)
        print()

        packages = result["packages"]
        auxiliary_info = result.get("auxiliary_info")

        # Show results
        print(f"OK Total packages extracted: {len(packages)}")
        if auxiliary_info:
            print(f"OK Auxiliary info extracted: YES")
        print()

        if packages:
            print("Packages Found:")
            print("-" * 80)
            for i, pkg in enumerate(packages, 1):
                print(f"\n{i}. {pkg.package_name}")
                print(f"   Canonical Key: {pkg.canonical_key}")
                print(f"   Property Type: {', '.join([pt.value for pt in pkg.property_type])}")
                print(f"   Purpose: {', '.join([p.value for p in pkg.purpose])}")
                print(f"   Lock-in: {pkg.lock_in_months} months")
                print(f"   Rate Breakdown:")
                for tier in pkg.rate_breakdown:
                    year_range = f"Year {tier.year_start}" + (
                        f"-{tier.year_end}" if tier.year_end and tier.year_end != tier.year_start else ""
                    ) if tier.year_end else f"Year {tier.year_start}+"
                    print(f"     - {year_range}: {tier.rate_percent}% ({tier.rate_type.value})")
                    if tier.spread:
                        print(f"       Spread: {tier.spread}%")
                print(f"   Source: {pkg.source_url}")

            print()
            print("-" * 80)

            # Show auxiliary info if available
            if auxiliary_info:
                print("\nAuxiliary Information (Fees & Terms):")
                print("-" * 80)
                print(f"Bank: {auxiliary_info.bank.value}")
                print(f"Source: {auxiliary_info.source_url}")
                print()
                print("Processing Fees:")
                if auxiliary_info.tenure_change_fee:
                    print(f"  Tenure change: ${auxiliary_info.tenure_change_fee:.2f}")
                if auxiliary_info.cashier_order_fee:
                    print(f"  Cashier's order: ${auxiliary_info.cashier_order_fee:.2f}")
                if auxiliary_info.redemption_statement_fee:
                    print(f"  Redemption statement: ${auxiliary_info.redemption_statement_fee:.2f}")
                if auxiliary_info.cpf_processing_fee:
                    print(f"  CPF processing: ${auxiliary_info.cpf_processing_fee:.2f}")
                if auxiliary_info.late_payment_fee:
                    print(f"  Late payment: ${auxiliary_info.late_payment_fee:.2f}")
                print()
                print("-" * 80)

            # Save to database
            print("\nSaving to database...")
            save_stats = db.save_packages(packages, deprecate_missing=False)
            print(f"OK Saved: {save_stats.get('inserted', 0)} inserted, {save_stats.get('updated', 0)} updated")

            # Get unique packages from database
            print("\nVerifying database...")
            active_packages = db.get_active_packages(bank=Bank.OCBC)
            print(f"OK Active OCBC packages in database: {len(active_packages)}")

            # Show canonical keys
            print("\nUnique canonical keys:")
            for pkg in active_packages:
                print(f"  - {pkg.canonical_key}")

            print()
            print("=" * 80)
            print("TEST COMPLETED SUCCESSFULLY")
            print("=" * 80)

        else:
            print("ERROR No packages found!")
            print()
            print("Possible reasons:")
            print("1. Website structure changed")
            print("2. Network/Firecrawl issues")
            print("3. Parser needs updating")
            return False

        return True

    except Exception as e:
        print()
        print(f"ERROR Test failed: {e}")
        import traceback
        traceback.print_exc()
        return False

    finally:
        db.close()


async def test_sora_rates():
    """Test SORA rates fetching"""
    print()
    print("=" * 80)
    print("SORA Rates Fetch Test")
    print("=" * 80)
    print()

    try:
        from src.services.sora_rates import SoraRatesService
        from src.config import Config

        config = Config()
        firecrawl = FirecrawlClient(api_key=config.firecrawl_api_key)

        print("Fetching SORA rates from MAS...")
        service = SoraRatesService(firecrawl_client=firecrawl)
        rates = await service.fetch_current_rates()

        print()
        print("Current SORA Base Rates:")
        print("-" * 80)
        for rate_type, rate_value in rates.items():
            print(f"  {rate_type}: {rate_value}%")
        print("-" * 80)
        print()

        # Calculate effective rates
        print("Example Effective Rate Calculation:")
        spread = 0.98
        effective_1m = rates.get("1M_SORA", 0) + spread
        print(f"  1M SORA + {spread}% spread = {effective_1m:.2f}%")
        print()

        print("OK SORA rates fetched successfully")
        return True

    except Exception as e:
        print(f"ERROR SORA fetch failed: {e}")
        import traceback
        traceback.print_exc()
        return False


async def main():
    """Run all tests"""
    results = []

    # Test 1: OCBC Orchestrator
    result1 = await test_ocbc_orchestrator()
    results.append(("OCBC Orchestrator", result1))

    # Test 2: SORA Rates
    result2 = await test_sora_rates()
    results.append(("SORA Rates", result2))

    # Summary
    print()
    print("=" * 80)
    print("TEST SUMMARY")
    print("=" * 80)
    for test_name, passed in results:
        status = "PASS" if passed else "FAIL"
        print(f"  {test_name}: {status}")
    print("=" * 80)
    print()

    # Exit code
    all_passed = all(result for _, result in results)
    sys.exit(0 if all_passed else 1)


if __name__ == "__main__":
    try:
        asyncio.run(main())
    except KeyboardInterrupt:
        print("\nTest interrupted by user")
        sys.exit(1)
