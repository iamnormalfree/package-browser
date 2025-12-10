# Phase 2 – Parser & Airtable Sync Roadmap

> Last updated: {{TODAY}}

## 1️⃣  Lock-in Phase-1 Deliverables

- [ ] **Unit-test `KeyBuilder`**  
  - happy-path (single purpose / property)  
  - mixed purpose & property arrays (deterministic order)  
  - `maskBankName` (e.g. DB S → D*****S, Maybank → M*****k)  
  - `snapToTier` (keeps exact threshold, rounds to nearest 1 000)  
- [ ] **Unit-test `DomainKnowledgeService`**  
  - loads `permutations.json` via `getPermutationRegistry()`  
  - registry length matches file  
  - contains canonical examples ("3M SORA", "5-Yrs Fixed")  
- [ ] **Commit + tag** – `v0.2-phase2-lockin`

## 2️⃣  Parser Integration & Smoke Tests

- [ ] Inject `canonicalKey` into `RuleBasedParser` output  
- [ ] Manual smoke: paste a UOB sheet and verify deterministic key in History panel  

## 3️⃣  FieldFormatter

- [ ] Create `src/utils/FieldFormatter.ts`  
- [ ] Flatten Legal-Subsidy, Remarks, AdditionalInfo into rich-text  
- [ ] Add unit tests with May 23 sheet sample

## 4️⃣  Corpus Expansion (Optional but valuable now)

- [ ] Add ≥3 examples each for DBS, OCBC, HSBC  
- [ ] Update `permutations.json` & `domainKnowledge.json` only if new permutations appear  
- [ ] Re-run validation script & log new accuracy

## 5️⃣  Extension QA Checklist

- [ ] Load unpacked extension (Dev mode)  
- [ ] Paste message variants (structured, promo, delta)  
- [ ] Verify: classification tags, `canonicalKey`, no SW errors  
- [ ] Build with analysis flag and inspect bundle size

## 6️⃣  PackageMapper Skeleton

- [ ] Define Airtable field mapping & immutability rules  
- [ ] Output `console.log` placeholder

## Continuous Learning

- Add quirks & fixes to `docs/development_learnings.md` after each debug session.