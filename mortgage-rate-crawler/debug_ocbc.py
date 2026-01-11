"""Debug OCBC scraping"""
import asyncio
import os
from dotenv import load_dotenv
from src.firecrawl import FirecrawlClient
from src.models import Bank
from src.scrapers.ocbc import OCBCScraper

load_dotenv()

async def main():
    firecrawl = FirecrawlClient(api_key=os.getenv("FIRECRAWL_API_KEY"))
    
    config = {
        "url": "https://www.ocbc.com/personal-banking/loans/new-purchase-of-hdb-private-property",
        "bank_full_name": "OCBC Bank",
    }
    
    scraper = OCBCScraper(Bank.OCBC, config, firecrawl)
    
    # Test Firecrawl
    print("=== Testing Firecrawl ===")
    response = firecrawl.scrape(
        url=config["url"],
        formats=["markdown", "html"],
        only_main_content=True,
    )
    
    print(f"Success: {response.success}")
    print(f"Credits used: {response.credits_used}")
    
    if response.data:
        markdown = response.data.get("markdown", "")
        html = response.data.get("html", "")
        
        print(f"\n=== Markdown Length: {len(markdown)} ===")
        print(markdown[:2000])
        
        # Save to file for inspection
        with open("debug_ocbc_markdown.txt", "w", encoding="utf-8") as f:
            f.write(markdown)
        
        print("\n=== Testing Extraction ===")
        packages = scraper.extract_rates(markdown)
        print(f"Packages found: {len(packages)}")
        
        if packages:
            for pkg in packages[:3]:
                print(f"\nPackage: {pkg.package_name}")
                print(f"  Rate: {pkg.rate_breakdown[0].rate_percent}%")
                print(f"  Type: {pkg.package_type}")
        else:
            print("No packages extracted - checking markdown content...")
            print(f"Contains 'SORA': {'SORA' in markdown}")
            print(f"Contains '%': {'%' in markdown}")
            print(f"Contains '|': {'|' in markdown}")

if __name__ == "__main__":
    asyncio.run(main())
