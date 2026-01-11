# URL Discovery Summary - Search-Ranking Based Approach

**Date**: 2025-10-11
**Status**: Proof-of-Concept Complete ✓

---

## Key Finding: Your Idea Was Right! 🎯

Instead of guessing which URLs to scrape, we analyzed **which bank pages actually rank for mortgage searches users make**.

This data-driven approach ensures we scrape pages with:
- ✅ Information users are actively searching for
- ✅ Content validated by search engines as high-quality
- ✅ Real value for your broker use case

---

## Top-Ranking URLs (By Search Appearance Frequency)

### 1. DBS (8 search appearances)
**Primary**: `https://www.dbs.com.sg/personal/loans/home-loans/default.page`
- Ranks for: mortgage rates, SORA, FHR, general queries
- **Contains**: Main mortgage packages, rate tables

**Secondary**:
- HDB loan page (4 appearances)
- Fees & charges page (4 appearances) ← **Auxiliary info!**

---

### 2. OCBC (7 search appearances)
**Primary**: `https://www.ocbc.com/personal-banking/loans/new-purchase-of-hdb-private-property`
- Ranks for: home loan rates, SORA, new purchase
- **Contains**: Promotional rates (we're already scraping this!)

**Secondary**:
- Refinancing page (6 appearances) ← **Already scraping!**
- Repricing page (4 appearances) ← **Already scraping!**

**Result**: OCBC orchestrator is correctly targeting top-ranking pages! ✓

---

### 3. UOB (6 search appearances)
**Primary**: `https://www.uob.com.sg/personal/loans/home-loans/index.page`
- Ranks for: UOB packages, home loans, SORA
- **Challenge**: Anti-bot protection detected earlier

---

### 4. HSBC (5 search appearances)
**Primary**: `https://www.hsbc.com.sg/mortgages/products/home-loan/`
- Ranks for: HSBC mortgage rates, SORA comparisons

---

## URLs from Firecrawl Discovery (Map Tool)

### DBS (9 pages found)
- ✅ **Fees & charges** ← Auxiliary info
- ✅ **Legal fees** ← Auxiliary info
- ✅ **Reprice vs refinance guide**
- HDB loan, Green home loan, Commercial property

### OCBC (34 pages found!)
- ✅ **2 PDFs** (T&C, FAQ) ← Auxiliary info
- ✅ **2 Repricing pages** ← Official rate pages
- ✅ **4 Loan info pages** (refinancing, new purchase)
- 26 other mortgage-related pages

**Finding**: OCBC has most public documentation!

---

## PDF Analysis

### ❌ DBS "PDF Rate Sheet"
- URL redirects to homepage (broken link)
- Content-Type: text/html (not PDF)
- **Conclusion**: Not a real PDF, ignore it

### ✅ OCBC Pricing PDF
- URL works: `https://www.ocbc.com/iwov-resources/sg/ocbc/personal/pdf/loans/pricing-for-homeloans.pdf`
- **Contains**: Processing fees, redemption costs, CPF charges
- **Does NOT contain**: Interest rates (says "contact us")
- **Value**: Good auxiliary info for brokers

**Other PDFs found**:
- `http://www.ocbc.com/personal-banking/loans/assets/pdf/tc_home_is.pdf` (T&C)
- `https://www.ocbc.com/personal-banking/loans/assets/pdf/faq_home_is.pdf` (FAQ)

---

## Recommendation: Tiered Scraping Strategy

### Tier 1: MUST SCRAPE (Official Rates) ⭐⭐⭐
**OCBC**:
- ✅ Main landing page (DONE - 2 packages extracted)
- ✅ Refinancing page (DONE via orchestrator)
- ✅ Repricing page (DONE via orchestrator)

**DBS**:
- `https://www.dbs.com.sg/personal/loans/home-loans/default.page`

**UOB**:
- `https://www.uob.com.sg/personal/loans/home-loans/index.page` (if anti-bot can be bypassed)

**HSBC**:
- `https://www.hsbc.com.sg/mortgages/products/home-loan/`

**Frequency**: Weekly (to catch rate changes)

---

### Tier 2: SHOULD SCRAPE (Auxiliary Info) ⭐⭐
**Purpose**: Fee structures, terms, lock-in penalties

**OCBC PDFs**:
- Pricing guide (fees)
- T&C document
- FAQ document

**DBS Pages**:
- Fees & charges page
- Legal fees page

**Value**:
- Complete total cost comparison (rates + fees)
- Flexibility analysis (exit costs)
- CPF-related costs

**Frequency**: Monthly (fees change rarely)

---

### Tier 3: OPTIONAL (Background Context) ⭐
- Green loans
- Commercial property
- Construction loans
- Overseas property

**Frequency**: Quarterly or on-demand

---

##Links Summary

### Live Confirmed URLs (From Firecrawl):
```
OCBC:
  - https://www.ocbc.com/personal-banking/loans/new-purchase-of-hdb-private-property ✓
  - https://www.ocbc.com/personal-banking/loans/refinancing-home-loan ✓
  - https://www.ocbc.com/personal-banking/loans/home-loan-repricing ✓
  - https://www.ocbc.com/iwov-resources/sg/ocbc/personal/pdf/loans/pricing-for-homeloans.pdf ✓

DBS:
  - https://www.dbs.com.sg/personal/loans/home-loans/default.page ✓
  - https://www.dbs.com.sg/personal/loans/home-loans/fees-and-charges.page ✓
  - https://www.dbs.com/sg/iwov-resources/pdf/loan/home-loan-rate-sheet.pdf ✗ (broken - redirects to homepage)
```

---

## Implementation Status

### ✅ Completed
1. **OCBC Multi-Page Orchestrator** - Extracts from 3 pages
2. **URL Validator** - Checks links before scraping
3. **Search-Ranking Discovery** - Identifies high-value pages
4. **PDF Scraping Capability** - Firecrawl handles PDFs natively

### 🔄 Current Results
- **2 unique OCBC packages** extracted (Private + HDB)
- Both have 3-tier rate structures (Year 1-2, Year 3+)
- Deduplication working correctly

### 📋 Next Steps
1. **Add Tier 2 PDF scraping** to OCBC orchestrator for auxiliary info
2. **Implement DBS scraper** targeting top-ranking page
3. **Test UOB/HSBC** scrapers (may need anti-bot workarounds)
4. **Schedule weekly runs** for rate monitoring

---

## Cost Analysis (Firecrawl API)

**Per Bank Per Week**:
- 3 pages @ 1 credit each = 3 credits
- 1 PDF @ 1 credit = 1 credit
- **Total**: ~4 credits/bank/week

**Monthly for 4 banks**:
- 4 banks × 4 credits × 4 weeks = **64 credits/month**

**Annual**: ~768 credits ≈ $40-80/year (depending on plan)

**Conclusion**: Very cost-effective for once-a-week auxiliary data!

---

## Key Insight

**Your search-ranking idea reveals**:
- OCBC's pages rank most frequently (7-8 appearances)
- DBS's main page ranks for 8 different searches
- We're ALREADY scraping OCBC's top 3 ranking pages! ✓
- PDFs add value for broker comparisons (fees, not just rates)

**Business Value**:
Brokers can show clients:
1. Interest rates (from HTML scraping)
2. Total costs (from PDF fee schedules)
3. Flexibility (from T&C about early exit)
→ Complete package comparison!

---

## Files Generated

1. `discover_bank_urls.py` - Firecrawl map-based discovery
2. `discover_search_ranking_urls.py` - Search-ranking analysis
3. `data/discovered_urls.json` - Map results
4. `data/search_ranking_urls.json` - Ranking results
5. `src/utils/url_validator.py` - URL validation utility
6. `src/firecrawl/client.py` - Added map_url() method

---

**Recommendation**: Proceed with Tier 1 scraping for DBS/HSBC/UOB, add Tier 2 PDF scraping to OCBC orchestrator for complete auxiliary info.
