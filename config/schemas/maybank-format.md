# Maybank Message Format Analysis

Source: `__fixtures__/examples/Maybank.txt`

## Layout Characteristics

1. **Privilege Onboarding lines**  
   Typically first: `Privilege onboarding S$30k for >500k Pte`, etc.

2. **Rate sections**  
   `3 years Fixed`, `2 years Fixed`, `Green Loan`, `1M SORA BUC` headers.
   Regex similar to other banks.

3. **Rate rows**  
   `Y1-3: 2.35% (Pte >500k / HDB >500k)` fixed; `Y1: 1M SORA + 0.45%` floating.

4. **Green loan discount lines**  
   `Green loan projects – 3bps off 1st year` – treat as feature/remark.

5. **Bullets** include DRP policy, notice of redemption, cash-out equity notes.

## Parsing Tips

* Detect `Green Loan` header to set feature flag.
* Cash-out notes should append to remarks.
* Minimum pledge lines: `min S$30k deposit` – parse subsidy/feature.
