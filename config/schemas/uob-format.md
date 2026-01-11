# UOB Message Format Analysis

Derived from `__fixtures__/examples/UOB.txt` (3 samples covering full rate sheets).

## Common Elements

1. Headings: `Latest updated as of <date>` possibly repeated; treat as section delimiter.

2. **Package section headers**  
   e.g. `3 years Fixed`, `5 years Fixed`, `3 years Fixed Flex`, `Completed 3M SORA (2 years lock in period)`  
   Pattern: `<num> years <label>` where label may include `Fixed`, `Fixed Flex`, `Fixed Plus`, etc. Optional trailing dash / note.

3. **Rate lines (canonical)**  
   `Y1-3: 2.30% (Pte >500k / HDB >500k)`  
   Regex:  
   ```regex
   ^Y(?<start>\d+)(?:-(?<end>\d+))?:\s+(?<rate>[\d.]+)%\s*\((?<splits>[^)]+)\)
   ```
   * splits contain one or two segments separated by `/` each in form `<Prop> >amount[km]`.

4. **Rate lines (floating)**  
   `Y1-2: 0.40% + 3M SORA (Pte >500k / >500k)`  
   Same regex but `rate` part becomes margin + index. Detect `SORA` to mark floating.

5. **Thereafter line** occasionally present: `Thereafter: 1% + 3M SORA`

6. **Feature bullets** start with dash `-`. Typical keywords: `Free conversion`, `partial payment`, `waiver due to sale`.

7. **Change indicators** appended to rate lines: `- New`, `- Reduced`. Regex `\s+-\s+(New|Reduced)`.

## Parsing Notes

* Must split property tiers to separate packages.
* For `Fixed Flex`, conversion remark implies lock-in still equals term but free conversion after 12m.
* `Completed 3M SORA` section includes explicit lock-in parenthesis; parse `2 years` as lockIn=2.
