# HSBC Message Format Analysis

Source: `__fixtures__/examples/HSBC.txt`

## Observed Patterns

1. **Premier / SmartMortgage qualifiers**  
   Messages often start with premier funding requirements or SmartMortgage explanation, followed by rate sheet.

2. **Section headers**  
   `3Yr Fixed`, `2Yr Fixed`, `Smartmortgage 3M SORA`, `Premier Fixed`.
   Regex: `^(?<term>\d)Yr\s+Fixed.*$` or `^Smartmortgage.*$`.

3. **Rate lines**  
   Fixed: `Y1-3: 2.25% (Pte >500k / HDB >500k)`  
   Smartmortgage: `Y1-3: 3M SORA + 0.85%`  (splits usually none)

4. **Premier funding rebate lines**  
   `$200k deposit – 0.10% reduction` style lines. Regex to capture deposit tier.

5. **Bullets** detailing cash incentives, partial payment policy.

## Parsing Considerations

* Detect `Smartmortgage` keyword → mark packageName suffix.
* Cash incentive lines map to subsidies.
* If `Premier` appears in header, set feature flag.
