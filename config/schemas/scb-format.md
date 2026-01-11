# Standard Chartered (SCB) Message Format Analysis

Source: `__fixtures__/examples/SCB.txt`

## Typical Layout

1. **Priority Mortgage Plus / Priority Banking headers**  
   Lines like `Priority Mortgage Plus – 0.10% offset` or `Priority Banking Onboarding Bonus $700` precede rate sheets.

2. **Section headers**  
   `3Yr Fixed`, `2Yr Fixed`, `MortgageOne 3M SORA`, etc.

3. **Rate lines**  
   Format mirrors UOB but SCB sometimes omits percentage symbol: `Y1-3: 2.25 (Pte >500k / HDB >500k)` – accommodate optional `%`.
   Regex tweak: `(?<rate>[\d.]+)%?`.

4. **Deposit offset packages**  
   Header contains `MortgageOne`, or bullet states `two-thirds deposits earn same rate`. Treat as feature flag.

5. **Bullets** mention waiver, priority onboarding bonus, online-application notes.

## Parsing Points

* If header includes `MortgageOne` or bullet includes `interest offset`, set packageName suffix `Offset`.
* Recognise `$700` bonus lines → map to subsidies.
