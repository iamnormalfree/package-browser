# Quick Fixes Needed - Priority Order

## 1. ASYNC BUG FIX (5 minutes) - CRITICAL

**File:** `src/scrapers/base.py`  
**Line:** 132  
**Current:**
```python
def _load_from_cache(self) -> Optional[str]:
    """Load from cache (14-day TTL)"""
```

**Fix:**
```python
async def _load_from_cache(self) -> Optional[str]:
    """Load from cache (14-day TTL)"""
```

**Why:** Function is being awaited on line 83 but is not async, causing error:
`"object NoneType can't be used in 'await' expression"`

---

## 2. OCBC PARSER FIX (30 minutes) - HIGH

**File:** `src/scrapers/ocbc.py`  
**Issue:** Parser expects table format with pipes, but content has narrative text

**Current Content Format:**
```
Year 1: 1M COMPOUNDED SORA + 0.98%
Year 2: 1M COMPOUNDED SORA + 0.98%
Thereafter: 1M COMPOUNDED SORA + 1.40%
```

**Fix Needed:**
Add pattern matching for "Year X: RATE" format in `_parse_markdown()` method

**Suggested Pattern:**
```python
# Match: "Year 1: 1M COMPOUNDED SORA + 0.98%"
pattern = r'Year\s+(\d+):\s+(.+?SORA.+?[\d.]+%)'
```

---

## 3. DBS URL FIX (15 minutes) - HIGH

**File:** `config/bank_urls.json`  
**Current URL:** `https://www.dbs.com.sg/iwov-resources/pdf/loan/home-loan-rate-sheet.pdf`  
**Issue:** Returns HTML homepage instead of PDF

**Options:**
1. Find alternative DBS rate page (non-PDF)
2. Use Firecrawl PDF-specific endpoint
3. Try direct PDF download and parse locally

**Test URL manually in browser first**

---

## 4. HSBC PARSER DEBUG (30 minutes) - MEDIUM

**File:** `src/scrapers/hsbc.py`  
**Issue:** Unknown format mismatch (need to inspect content)

**Action Items:**
1. Create debug script similar to `debug_ocbc.py`
2. Save HSBC markdown to file
3. Analyze actual content structure
4. Update parser patterns accordingly

---

## 5. VALIDATION IMPROVEMENT (15 minutes) - LOW

**File:** `src/scrapers/base.py` line 151  
**Current:**
```python
def _validate_packages(self, packages: List[MortgageRatePackage]) -> List[MortgageRatePackage]:
    """Validate packages meet quality standards"""
    if len(packages) < 5:
        logger.warning("low_package_count", bank=self.bank.value, count=len(packages))
    return packages
```

**Issue:** Requires minimum 5 packages but logs warning and continues

**Suggested Fix:**
- Lower threshold to 1-2 packages for initial testing
- Or: Add more detailed validation logging

---

## Testing After Fixes

```bash
# 1. Test single bank after async fix
python crawl.py --banks OCBC

# 2. Test all banks
python crawl.py

# 3. Verify exports
cat data/rates_latest.json
cat data/rates_comparison.json

# 4. Check database
python -c "import sqlite3; conn = sqlite3.connect('data/rates.db'); print('Packages:', conn.execute('SELECT COUNT(*) FROM packages').fetchone()[0])"
```

---

## Expected Results After Fixes

- Async cache loading: WORKING
- OCBC packages: 1-3 extracted
- DBS packages: TBD (depends on URL fix)
- HSBC packages: TBD (depends on debug findings)

**Success Criteria:** At least 1 bank extracting packages successfully

---

## Debug Files Created

These files have actual content for analysis:
- `debug_ocbc_markdown.txt` (16.5 KB) - OCBC content
- `debug_dbs_markdown.txt` (3.2 KB) - DBS content (incorrect)
- `TEST_REPORT.md` - Full technical report
- `TESTING_SUMMARY.txt` - Executive summary

---

## Order of Operations

1. Fix async bug (base.py) - 5 min
2. Test to verify async fix works
3. Fix OCBC parser - 30 min
4. Test OCBC extraction
5. Debug/fix DBS URL - 15 min
6. Create HSBC debug script - 15 min
7. Fix HSBC parser - 30 min
8. Full integration test

**Total Time:** ~2 hours to working state
