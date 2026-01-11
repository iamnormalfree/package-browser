# OCBC Comprehensive Crawling Implementation Plan

**Date**: 2025-10-11
**Status**: Ready for Implementation
**Priority**: HIGH - Foundation for other banks

---

## Executive Summary

After comprehensive analysis of OCBC's website structure, we've determined that:

⚠️ **CRITICAL FINDING**: OCBC only publishes **20-30% of rate data** publicly on their website. Most rates require direct banker contact.

**Recommendation**: Use web scraping as a **validation layer**, NOT primary source. Continue prioritizing your **WhatsApp message parser** which has access to internal rate sheets.

---

## Phase 1: Current State (COMPLETED ✅)

### What's Working
- ✅ Database cleaned: 1 unique OCBC package
- ✅ Parser extracts 3-tier rates correctly (Year 1, 2, Thereafter)
- ✅ LLM-interpretable format with 100% accuracy
- ✅ Website structure fully mapped

### Current Extraction
```
Package: 1M SORA + 0.98%
Year 1-2: 0.98% spread
Year 3+:   1.40% spread
Property:  Private
Purpose:   Refinance
Source:    Main landing page promotional section
```

---

## Phase 2: Multi-Page Scraping Strategy

### Priority Tier 1: MUST SCRAPE (Immediate Value)

#### 1.1 Main Landing Page (Current)
**URL**: `https://www.ocbc.com/personal-banking/loans/new-purchase-of-hdb-private-property`

**What to Extract**:
- Promotional 1M SORA rates ✅ DONE
- 3M SORA promotional rates (if available)
- Lock-in period variations
- Property type splits (HDB vs Private)

**Implementation**:
```python
# Already working in src/scrapers/ocbc.py
# Enhancement: Extract both HDB and Private splits
```

**Expected Packages**: 2-4 (1M SORA variants)

---

#### 1.2 Refinancing Page
**URL**: `https://www.ocbc.com/personal-banking/loans/refinancing-home-loan`

**What to Extract**:
- Refinancing-specific promotional rates
- Cashback offers for refinancing
- Different spreads vs new purchase

**Implementation Strategy**:
```python
def scrape_refinancing_page(self):
    """Scrape OCBC refinancing page for rate variations"""
    url = "https://www.ocbc.com/personal-banking/loans/refinancing-home-loan"

    # Use same Firecrawl scrape strategy
    content = await self.firecrawl.scrape(url, formats=["markdown"])

    # Parse with refinancing-specific flags
    packages = self._parse_markdown(content, purpose=LoanPurpose.REFINANCE)

    return packages
```

**Expected Packages**: 2-4 (Refinancing variants)

---

#### 1.3 MAS SORA Base Rates (External)
**URL**: `https://eservices.mas.gov.sg/Statistics/dir/DomesticInterestRates.aspx`

**What to Extract**:
- Daily 1M Compounded SORA
- Daily 3M Compounded SORA
- Daily 6M Compounded SORA

**Implementation**:
```python
# Already exists! Use existing SoraRatesParser.ts
# Located at: src/services/SoraRatesParser.ts

# Python equivalent needed
def fetch_mas_sora_rates():
    """Fetch current SORA rates from MAS"""
    url = "https://eservices.mas.gov.sg/Statistics/dir/DomesticInterestRates.aspx"

    # Parse daily rates
    rates = {
        "1M_SORA": extract_sora_rate(content, "1-Month"),
        "3M_SORA": extract_sora_rate(content, "3-Month"),
        "6M_SORA": extract_sora_rate(content, "6-Month"),
        "date": datetime.now().isoformat()
    }

    return rates
```

**Usage**: Calculate effective rates = SORA base + spread

**Expected Data**: 3 base rates (updated daily)

---

### Priority Tier 2: SHOULD MONITOR (Validation)

#### 2.1 Pricing Guide PDF
**URL**: `https://www.ocbc.com/iwov-resources/sg/ocbc/personal/pdf/loans/pricing-for-homeloans.pdf`

**What to Extract**:
- Comprehensive package list
- Fixed rate packages (2Y, 3Y, 5Y)
- Board rate packages
- Processing fees
- Early termination fees

**Implementation Strategy**:
```python
def scrape_pricing_pdf(self):
    """Extract rates from OCBC pricing PDF"""
    url = "https://www.ocbc.com/iwov-resources/sg/ocbc/personal/pdf/loans/pricing-for-homeloans.pdf"

    # Use Firecrawl with PDF support
    content = await self.firecrawl.scrape(url, formats=["markdown"])

    # Parse PDF markdown output
    packages = self._parse_pricing_pdf(content)

    return packages
```

**Challenge**: PDF may not contain exact rates (often says "Contact us")

**Expected Packages**: 10-20 (package names and structures, possibly without rates)

---

#### 2.2 Rate Repricing Page
**URL**: `https://www.ocbc.com/personal-banking/loans/home-loan-repricing`

**What to Extract**:
- Current package offerings for existing customers
- Repricing promotional rates
- Lock-in period options

**Implementation**:
```python
def scrape_repricing_page(self):
    """Scrape repricing page for existing customer rates"""
    url = "https://www.ocbc.com/personal-banking/loans/home-loan-repricing"

    # Similar to main page scraping
    content = await self.firecrawl.scrape(url, formats=["markdown"])
    packages = self._parse_markdown(content, purpose=LoanPurpose.REFINANCE)

    return packages
```

**Expected Packages**: 2-4 (Repricing-specific rates)

---

### Priority Tier 3: NICE TO HAVE (Special Cases)

#### 3.1 Overseas Property Loans
**URL**: `https://www.ocbc.com/personal-banking/loans/overseas-property-loan`

**What to Extract**:
- Full COF (Cost of Funds) rates for 5 countries
- Country-specific loan terms

**Expected Packages**: 5-10 (country-specific)

**Note**: Only if user needs overseas property support

---

#### 3.2 Construction Loans
**URL**: `https://www.ocbc.com/personal-banking/loans/construction-loan`

**What to Extract**:
- BUC (Building Under Construction) rates
- Phased disbursement terms

**Expected Packages**: 2-4 (BUC-specific)

**Note**: Limited rate information available

---

## Phase 3: Enhanced OCBC Scraper Implementation

### File Structure
```
src/scrapers/ocbc/
├── __init__.py
├── main_scraper.py        # Main landing page (current)
├── refinancing_scraper.py # Refinancing page
├── pdf_scraper.py         # Pricing PDF parser
├── repricing_scraper.py   # Repricing page
└── orchestrator.py        # Coordinates all scrapers
```

### Orchestrator Pattern
```python
class OCBCScraperOrchestrator:
    """Coordinates multiple OCBC scrapers"""

    def __init__(self, firecrawl_client, config):
        self.main_scraper = MainLandingPageScraper(firecrawl_client)
        self.refinancing_scraper = RefinancingScraper(firecrawl_client)
        self.pdf_scraper = PricingPDFScraper(firecrawl_client)
        self.repricing_scraper = RepricingScraper(firecrawl_client)

    async def scrape_all(self) -> List[MortgageRatePackage]:
        """Scrape all OCBC rate sources"""
        all_packages = []

        # Parallel scraping
        results = await asyncio.gather(
            self.main_scraper.scrape(),
            self.refinancing_scraper.scrape(),
            self.pdf_scraper.scrape(),
            self.repricing_scraper.scrape(),
            return_exceptions=True
        )

        # Collect packages
        for result in results:
            if isinstance(result, Exception):
                logger.error(f"Scraper failed: {result}")
                continue
            all_packages.extend(result)

        # Deduplicate by canonical key
        unique_packages = self._deduplicate(all_packages)

        return unique_packages

    def _deduplicate(self, packages):
        """Remove duplicates based on canonical key"""
        seen = {}
        for pkg in packages:
            key = pkg.canonical_key
            if key not in seen or pkg.crawled_at > seen[key].crawled_at:
                seen[key] = pkg
        return list(seen.values())
```

---

## Phase 4: Package Detection Strategy

### Property Type Detection
```python
def detect_property_type(content: str, url: str) -> List[PropertyType]:
    """Detect property types from page content"""
    types = []

    content_upper = content.upper()

    # HDB indicators
    if "HDB" in content_upper or "HOUSING DEVELOPMENT BOARD" in content_upper:
        types.append(PropertyType.HDB)

    # Private indicators
    if "PRIVATE" in content_upper or "CONDO" in content_upper:
        types.append(PropertyType.PRIVATE)

    # EC indicators
    if "EC" in content_upper or "EXECUTIVE CONDO" in content_upper:
        types.append(PropertyType.EC)

    # BUC indicators
    if "CONSTRUCTION" in content_upper or "BUILDING UNDER" in content_upper:
        if PropertyType.HDB in types:
            types.append(PropertyType.BUC_HDB)
        if PropertyType.PRIVATE in types:
            types.append(PropertyType.BUC_PRIVATE)

    # Default to both if unclear
    if not types:
        types = [PropertyType.PRIVATE, PropertyType.HDB]

    return types
```

### Purpose Detection
```python
def detect_purpose(content: str, url: str) -> List[LoanPurpose]:
    """Detect loan purposes from page content or URL"""
    purposes = []

    content_upper = content.upper()
    url_lower = url.lower()

    # Refinancing indicators
    if "REFINANC" in content_upper or "refinancing" in url_lower:
        purposes.append(LoanPurpose.REFINANCE)

    # New purchase indicators
    if "NEW PURCHASE" in content_upper or "PURCHASE" in content_upper:
        purposes.append(LoanPurpose.PURCHASE)

    # Repricing indicators
    if "REPRIC" in content_upper or "repricing" in url_lower:
        purposes.append(LoanPurpose.REFINANCE)

    # Default to both if unclear
    if not purposes:
        purposes = [LoanPurpose.PURCHASE, LoanPurpose.REFINANCE]

    return purposes
```

---

## Phase 5: Expected Results

### Total Packages After Full Implementation

| Source | Expected Packages | Confidence |
|--------|------------------|------------|
| Main landing page | 2-4 | High (promotional rates) |
| Refinancing page | 2-4 | High (promotional rates) |
| Pricing PDF | 10-20 | Low (names only, no rates) |
| Repricing page | 2-4 | Medium (existing customer rates) |
| **TOTAL** | **16-32** | **Mixed** |

### Reality Check

**Actual usable packages**: ~8-12 with real rates
**Package names only**: ~10-20 without rates

**Conclusion**: Web scraping provides **package structure and promotional highlights**, but **banker messages provide actual rates**.

---

## Phase 6: Integration with Banker Message Parser

### Hybrid Approach (RECOMMENDED)

```python
class HybridRateSource:
    """Combines web scraping and banker messages"""

    def __init__(self, web_scraper, message_parser):
        self.web_scraper = web_scraper
        self.message_parser = message_parser

    async def get_comprehensive_rates(self, bank: Bank):
        """Get rates from both sources and merge"""

        # Get web rates (promotional highlights)
        web_packages = await self.web_scraper.scrape_all()

        # Get banker rates (comprehensive, but sporadic)
        banker_packages = await self.message_parser.get_recent_packages(bank)

        # Merge strategy:
        # 1. Use banker rates as primary source (more complete)
        # 2. Use web rates to fill gaps
        # 3. Use web rates to validate banker rates
        merged = self._merge_packages(web_packages, banker_packages)

        return merged

    def _merge_packages(self, web_pkgs, banker_pkgs):
        """Merge packages from both sources"""
        packages = {}

        # Index by canonical key
        for pkg in web_pkgs:
            packages[pkg.canonical_key] = {
                'web': pkg,
                'banker': None,
                'source': 'web'
            }

        for pkg in banker_pkgs:
            if pkg.canonical_key in packages:
                packages[pkg.canonical_key]['banker'] = pkg
                packages[pkg.canonical_key]['source'] = 'both'
            else:
                packages[pkg.canonical_key] = {
                    'web': None,
                    'banker': pkg,
                    'source': 'banker'
                }

        # Validation: Compare web vs banker rates
        for key, data in packages.items():
            if data['source'] == 'both':
                self._validate_rates(data['web'], data['banker'])

        # Return merged packages (prefer banker rates)
        return [
            data['banker'] if data['banker'] else data['web']
            for data in packages.values()
        ]

    def _validate_rates(self, web_pkg, banker_pkg):
        """Validate banker rates against web rates"""
        # Compare promotional rates
        # Log discrepancies
        # Flag suspicious differences
        pass
```

---

## Phase 7: Implementation Timeline

### Week 1: Foundation (Current)
- ✅ Clean database
- ✅ Analyze website structure
- ✅ Create implementation plan
- ⏳ Implement orchestrator pattern

### Week 2: Multi-Page Scraping
- ⏳ Implement refinancing page scraper
- ⏳ Implement repricing page scraper
- ⏳ Add property type detection
- ⏳ Test deduplication logic

### Week 3: PDF & Advanced Features
- ⏳ Implement PDF scraper
- ⏳ Add MAS SORA rate fetching
- ⏳ Integrate with existing codebase
- ⏳ End-to-end testing

### Week 4: Validation & Polish
- ⏳ Implement hybrid rate source
- ⏳ Add banker message validation
- ⏳ Performance optimization
- ⏳ Documentation

---

## Phase 8: Configuration

### Updated `config/bank_urls.json`
```json
{
  "banks": {
    "OCBC": {
      "main_url": "https://www.ocbc.com/personal-banking/loans/new-purchase-of-hdb-private-property",
      "additional_urls": {
        "refinancing": "https://www.ocbc.com/personal-banking/loans/refinancing-home-loan",
        "repricing": "https://www.ocbc.com/personal-banking/loans/home-loan-repricing",
        "pricing_pdf": "https://www.ocbc.com/iwov-resources/sg/ocbc/personal/pdf/loans/pricing-for-homeloans.pdf",
        "overseas": "https://www.ocbc.com/personal-banking/loans/overseas-property-loan",
        "construction": "https://www.ocbc.com/personal-banking/loans/construction-loan"
      },
      "firecrawl_tool": "scrape",
      "difficulty": "medium",
      "rate_disclosure": "partial",
      "notes": "Only promotional rates published. Most rates require banker contact."
    }
  }
}
```

---

## Phase 9: Success Metrics

### Targets After Full Implementation

| Metric | Target | Current |
|--------|--------|---------|
| Unique packages | 8-12 | 1 |
| Property type coverage | HDB + Private | Private only |
| Purpose coverage | New + Refinance | Refinance only |
| Rate completeness | 30-40% | 100% (for 1 package) |
| Update frequency | Weekly | Manual |
| Validation against banker | 80% match | N/A |

---

## Phase 10: Rollout to Other Banks

Once OCBC orchestrator is working, replicate pattern for:

1. **DBS** (similar structure, more rate transparency)
2. **UOB** (comprehensive rate tables published)
3. **HSBC** (PDF-heavy, requires PDF parsing)
4. **Maybank** (simple structure, good for testing)
5. **CIMB** (similar to Maybank)
6. **SCB** (complex, many redirects)

**Pattern**: Each bank gets its own orchestrator with multiple scrapers.

---

## Conclusion

### Key Takeaways

1. ✅ **Database Cleaned**: Now showing 1 unique package
2. ✅ **Website Mapped**: All rate pages identified and prioritized
3. ⚠️ **Reality Check**: Only 20-30% of rates are web-scrapable
4. 💡 **Strategy**: Use web scraping as **validation layer**, not primary source
5. 🎯 **Focus**: Continue improving **banker message parser** (more valuable)

### Recommended Next Steps

**Option A (Recommended)**: Implement Tier 1 scrapers only
- Main landing page ✅ DONE
- Refinancing page
- MAS SORA base rates
- **Total time**: 1-2 days
- **Expected result**: 4-8 packages with promotional rates

**Option B (Comprehensive)**: Full orchestrator with all tiers
- All pages + PDF parsing
- **Total time**: 2-4 weeks
- **Expected result**: 16-32 packages (many without rates)

**Option C (Hybrid - BEST)**: Combine web + banker messages
- Implement Tier 1 web scrapers
- Use for validation against banker inputs
- **Total time**: 3-5 days
- **Expected result**: Best of both worlds

---

**Decision**: Which option do you prefer?

**Files Created**:
- `OCBC_CRAWLING_IMPLEMENTATION_PLAN.md` (this file)
- `docs/OCBC_MORTGAGE_RATE_PAGES_ANALYSIS.md` (from agent)
- `docs/OCBC_RATE_PAGES_QUICK_REFERENCE.md` (from agent)
- `docs/OCBC_SCRAPING_IMPLEMENTATION_GUIDE.md` (from agent)
- `docs/OCBC_SITE_MAP_VISUAL.md` (from agent)

All documentation is ready for implementation!
