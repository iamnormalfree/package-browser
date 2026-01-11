# OCBC Message Format Analysis

Derived from `__fixtures__/examples/OCBC.txt` (3 representative samples).

## Common Structure

1. **Heading / meta lines**  
   Examples: `STRICTLY NO CIRCULATION`, `As of 19/07/2025`  
   These lines are informational; ignore while parsing.

2. **Condensed rate rows**  
   Pattern: `<amt><unit> <PropType> <index> <r1> <r2> <r3> <r4>`  
   * `amt` – numeric, may contain `K`, `M` or plain number.  
   * `PropType` – `HDB`, `Pte`, `HDB/500K Pte`, etc.  
   * `index` – `3M SORA`, `1M SORA`.  
   * 4 margin columns correspond to Y1–Y4 spreads.  
   Regex:  
   ```regex
   ^(?<amount>[\d.]+[KM])\s+(?<ptype>HDB|Pte|HDB\/Pte|HDB\/\d+K\s+Pte)\s+(?<index>[13]M\s+SORA)\s+(?<y1>[\d.]+)\s+(?<y2>[\d.]+)\s+(?<y3>[\d.]+)\s+(?<y4>[\d.]+)$
   ```

3. **Floating packages with min-loan add-on**  
   Example block:
   ```
   1.3M PUR ⬇
   + 350K Fresh Funds / Existing ⬆
   .3 .35 .5 .75
   ```
   Interpretation: header gives min loan, second line gives fresh-fund qualifier, third line gives margins (Y1–Y4).  
   Handle with 3-line stateful parser.

4. **BUC sections**  
   Start line contains `BUC` + min amount + `no CR`.  
   Subsequent lines are condensed rate rows (similar pattern) but end with `.6` (Y5 / thereafter).  

5. **Fixed-rate blocks**  
   Header lines: `2yr fixed 2% min 2m`, `3yr fixed 1.95% min 2m`, etc.  
   Regex:
   ```regex
   ^(?<term>[23])yr fixed\s+(?<rate>[\d.]+)%\s+min\s+(?<min>[\d.]+[km])
   ```

6. **Feature / remark bullets**  
   Lines starting with dash or containing keywords `Can appeal`, `Cannot appeal`.

## Parsing Notes

* Always uppercase `K/M` to compute minLoan.  
* When property split appears as `400K HDB/500K Pte`, create two packages.  
* `.6` column in BUC rows should be mapped to Y5 interest or thereafter spread.  
* Arrows `⬆⬇` are cosmetic.

