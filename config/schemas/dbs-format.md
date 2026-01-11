# DBS Message Format Analysis

Sources: `__fixtures__/examples/DBS.txt`

## Key Patterns

1. **Section Headers**  
   • `FHR6 packages`, `3M SORA Packages`, `5-Yr Fixed`  
   General regex: `^(?<years>\d+)[- ]?yr\s+Fixed.*$` or `^FHR\d+.*$`.

2. **Rate lines**  
   Format A (fixed / floating with splits):  
   `Y1-3: 2.30% (Pte >500k / HDB >500k)` – Same regex as UOB.  
   Format B (DBS Easy Switch):  
   `Y1-4: 3M SORA + 0.33%` – no splits, apply to current header’s property context.

3. **Cash rebate lines**  
   `>S$1m – $3,500 cash rebate`  
   Regex: `^>\s?S?\$?(?<min>[\d.]+[km]).*\$(?<rebate>[\d,]+)`.

4. **FHR index rates**  
   Appear as `FHR6 + 0.80%`. Treat like floating index.

5. **Remarks / bullets** starting with dash `-`.

## Notes for Parser

* Recognise `FHR\d+` as floating index distinct from SORA.
* Cash rebate lines should populate subsidies/remarks.
* Some headers imply Treasures variant (wealth tiers). Separate package if rebate differs.
