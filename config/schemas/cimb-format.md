# CIMB Message Format Analysis

Source: `__fixtures__/examples/CIMB.txt`

## Typical Structures

1. **Privilege onboarding header** – messages may start with promo lines (privilege onboarding) followed by rates.

2. **Rate-sheet sections**  
   Headers: `3 years Fixed`, `2 years Fixed`, `3M SORA (completed)`

3. **Rate lines (simpler splits)**  
   Example: `Y1-3: 2.58% (Pte >800k)` – often only single property type; HDB lines follow separately.
   Regex same as UOB but splits may lack `/`.

4. **Legal / valuation subsidy bullets** start with dash `- 0.3% legal subsidy capped at $2k`.

5. **Promo only messages** – pure text bullets with no rate lines, captured by LLM path.

## Parsing Adjustments

* Accept split with single segment.
* Detect `legal subsidy`, `valuation subsidy` bullet lines; map to subsidies.
* If no property type in split but header includes `HDB`, assume that type.
