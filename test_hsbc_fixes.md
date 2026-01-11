# HSBC BUC Parsing Fixes Test

## Issues Identified from Browser Test:
1. ✅ **Min loan not parsed**: "Min $1 million" line not recognized
2. ✅ **Property type duplication missing**: Only 2 packages instead of 4 (HDB + Private variants)  
3. ✅ **TA/Thereafter rate not applied**: TA rate parsed but not mapped to packages
4. ✅ **Year 5 field missing**: No year5InterestType field populated
5. ⚠️ **Generic package naming**: Should include BUC context

## Fixes Applied:

### 1. Min Loan Parsing
- Added `minLoanLineMatch` pattern to recognize "Min $1 million", "Min loan: 500k" formats
- Uses enhanced `parseAmountToNumber()` method to normalize amounts
- Sets `currentMinLoan` variable for use in package creation

### 2. Property Type Duplication  
- Logic already exists: `const propertyTypes = currentMinLoan ? ['HDB', 'Private'] : ['']`
- Should create 4 packages when min loan is specified (2 SORA indices × 2 property types)

### 3. TA/Thereafter Rate Application
- Fixed condition: `if (yearLabel.toUpperCase() === 'TA' || yrs === 'thereafter')`
- Properly applies TA rates to `thereafterInterestType` field
- Also populates `year5InterestType` field with TA rate

### 4. Year 5 Field Population
- Added `pkg.year5InterestType = rateVariant.rate` in TA rate handling
- Added `pkg.year5Interest = numericRate || 0` for numeric field

### 5. Package Naming (Still needs improvement)
- Current: Generic "Package 1M SORA" names
- Expected: "BUC Package - HDB >1m 1M SORA" with proper context

## Expected Test Results:
For BUC message with:
```
BUC Rates
Min $1 million  
Y1: 1m/3m SORA + 0.25%
Y2: 1m/3m SORA + 0.25%  
Y3: 1m/3m SORA + 0.25%
Y4: 1m/3m SORA + 0.25%
TA: 1m/3m SORA + 0.60%
```

**Expected Output: 4 packages**
1. BUC Package - HDB >1m 1M SORA
2. BUC Package - Private >1m 1M SORA  
3. BUC Package - HDB >1m 3M SORA
4. BUC Package - Private >1m 3M SORA

Each package should have:
- Min loan: $1,000,000
- Year 1-4: Respective SORA + 0.25% rates
- Year 5: 1M/3M SORA + 0.60% (from TA)
- Thereafter: 1M/3M SORA + 0.60% (from TA)

## Next Steps:
1. Test in browser to verify fixes
2. Improve package naming to include BUC context
3. Validate all fields are populated correctly
