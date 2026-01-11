"""Debug DBS PDF scraping"""
import asyncio
import os
from dotenv import load_dotenv
from src.firecrawl import FirecrawlClient
from src.models import Bank
from src.scrapers.dbs import DBSScraper

load_dotenv()

async def main():
    firecrawl = FirecrawlClient(api_key=os.getenv("FIRECRAWL_API_KEY"))
    
    config = {
        "url": "https://www.dbs.com.sg/iwov-resources/pdf/loan/home-loan-rate-sheet.pdf",
        "bank_full_name": "DBS Bank",
    }
    
    scraper = DBSScraper(Bank.DBS, config, firecrawl)
    
    # Test Firecrawl
    print("=== Testing Firecrawl PDF ===")
    response = firecrawl.scrape(
        url=config["url"],
        formats=["markdown", "html"],
        only_main_content=True,
    )
    
    print(f"Success: {response.success}")
    print(f"Credits used: {response.credits_used}")
    
    if response.data:
        markdown = response.data.get("markdown", "")
        
        print(f"\n=== Markdown Length: {len(markdown)} ===")
        print(markdown[:3000])
        
        # Save to file
        with open("debug_dbs_markdown.txt", "w", encoding="utf-8") as f:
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
            print("No packages extracted - analyzing content...")
            print(f"Contains 'SORA': {'SORA' in markdown}")
            print(f"Contains 'DBS': {'DBS' in markdown}")
            print(f"Contains '%': {'%' in markdown}")

if __name__ == "__main__":
    asyncio.run(main())
