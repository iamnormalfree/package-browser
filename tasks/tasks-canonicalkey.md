## Relevant Files

- `src/config/permutations.json` – Central registry of canonical package names (e.g. **3M SORA**, **2Yrs FixFlex-12**, **FHR**, …).
- `src/utils/KeyBuilder.ts` – Pure utility that converts a `ParsedPackage` into a deterministic `canonicalKey`.
- `src/utils/FieldFormatter.ts` – Formats Legal Subsidy / Cash Rebate, Remarks and Additional-Info blobs into rich-text strings.
- `src/services/PackageMapper.ts` – Maps a `ParsedPackage` into an Airtable-ready record (includes `canonicalKey` and multi-select arrays).
- `src/services/AirtableSyncService.ts` – Create / Update logic, merge-on-undefined strategy & BUC-specific comparison rules.
- `src/ai/RuleBasedParser.ts` – Will be updated to emit formatted blobs, split multi-purpose packages and call `KeyBuilder`.
- `src/utils/__tests__/KeyBuilder.test.ts` – Unit tests for key generation (masking, multi-value handling).
- `src/utils/__tests__/FieldFormatter.test.ts` – Unit tests for subsidy / remarks / info formatting.
- `src/services/__tests__/AirtableSyncService.test.ts` – Unit tests for create / update / merge behaviour with mock Airtable client.

### Notes

- Tests live next to implementation files inside `__tests__` folders.
- Run all tests with `npx jest`.
- Store an optional hidden “CanonicalKey” field in Airtable to enable idempotent look-ups.

## Tasks

- [x] **1.0 Extract Permutation Registry**
  - [x] 1.1 Create `src/config/permutations.json` and seed with current permutation list (10 items + FHR).
  - [x] 1.2 Remove hard-coded list from `domainKnowledge.json`.
  - [x] 1.3 Extend `DomainKnowledgeService` to load the JSON file (fallback to in-memory list if file missing).
  - [x] 1.4 Add type definition `PermutationRegistry` in `src/utils/types.ts`.
  - [x] 1.5 Update any existing imports/tests to use the new registry location.

- [x] **2.0 Implement Canonical KeyBuilder**
  - [x] 2.1 Create `src/utils/KeyBuilder.ts`.
  - [x] 2.2 Implement `maskBankName(bank: string): string` (first letter + ***** + last letter).
  - [x] 2.3 Implement `buildCanonicalKey(pkg: ParsedPackage): string`:
        - Join fields with `|`.
        - Sort multi-value arrays (`PropertyType`, `Purpose`) and join with `+`.
  - [x] 2.4 Export helper `snapToTier(amount: number): number` for tier normalisation.
  - [x] 2.5 Write Jest tests covering single-value and multi-value scenarios, masking, tier snapping.

- [x] **3.0 Parser Integration of Canonical Key**
  - [x] 3.1 Add `canonicalKey` property to `ParsedPackage` & `MortgagePackage` types.
  - [x] 3.2 Update `RuleBasedParser` to call `KeyBuilder` after each package object is completed.
  - [x] 3.3 Update LLM prompt template instructions to mention canonical key requirements (for fallback LLM extraction).
  - [x] 3.4 Ensure `examples` validator checks `canonicalKey` uniqueness.

- [x] **4.0 Create FieldFormatter for Subsidy / Remarks / Info**
  - [x] 4.1 Implement `formatLegalBlock`, `formatRemarks`, `formatAdditionalInfo` in `src/utils/FieldFormatter.ts`.
  - [x] 4.2 Use markdown bullet style inside formatted strings.
  - [x] 4.3 Write unit tests with sample inputs (from user examples) → expected outputs.

- [x] **5.0 Enhance RuleBasedParser**
  - [x] 5.1 Add regex detection for Legal Subsidy / Cash Rebate blocks (pct + cap / tier tables).
  - [x] 5.2 Capture feature bullets (Free Conversion, Waiver, Partial Payment) into `remarks` array.
  - [x] 5.3 Detect multi-purpose messages (“New (No) Refi (Yes)”) and split packages when subsidy differs.
  - [x] 5.4 For BUC sections: flag `propertyCategory = PTE BUC/HDB BUC`, set `lockInPeriod = 0`.
  - [x] 5.5 Pass captured data through `FieldFormatter` before assigning to package fields.

- [x] **6.0 Build PackageMapper**
  - [x] 6.1 Create `src/services/PackageMapper.ts`.
  - [x] 6.2 Map each `ParsedPackage` field to Airtable columns, defaulting undefined…existing merge logic later.
  - [x] 6.3 Include hidden `CanonicalKey` property.
  - [x] 6.4 Unit test mapping with a mocked `ParsedPackage`.

- [x] **7.0 Implement AirtableSyncService**
  - [x] 7.1 Scaffold service with methods `findByKey`, `createRecord`, `updateRecord`, `syncPackages`.
  - [x] 7.2 Implement merge-on-undefined strategy for mutable fields.
  - [x] 7.3 Implement BUC comparison rules (only benchmark/spread/features trigger update).
  - [x] 7.4 Append change log lines to a “Change History” table or console (mock for tests).
  - [x] 7.5 Inject API key & base ID via environment variables.

- [x] **8.0 Add Jest Tests & CI Hook**
  - [x] 8.1 Test CanonicalKey uniqueness across all 14 UOB examples (fixture).
  - [x] 8.2 Test AirtableSync merge logic with various delta-update messages.
  - [x] 8.3 Add npm script `test:ci` to run jest with coverage.
  - [x] 8.4 Update GitHub Actions (or local CI) to run `npm run test:ci` on pull-request.