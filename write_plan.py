import os

content = """# Airtable Integration Architecture Analysis & Consolidation Plan

**Analysis Date:** 2025-10-02  
**Analyst:** Integration Architecture Specialist  
**Project:** PackagesBrowser - Mortgage Package Parser & Airtable Sync System

---

## Executive Summary

This document analyzes the current Airtable integration architecture with 3 services (AirtableSyncService, AirtableService, AirtableConfigService), evaluates schema migration status (80% complete), and provides consolidation recommendations.

### Key Findings

1. **Service Redundancy:** 3 separate services with overlapping CRUD responsibilities
2. **Schema Migration:** Dual format (legacy + structured) requires completion
3. **CanonicalKey Implementation:** Present but has schema field mismatches  
4. **Conflict Resolution:** Basic BUC logic needs SORA rate change detection
5. **Field Mapping:** Runtime schema inspection underutilized

---

## 1. Service Responsibility Matrix

| Responsibility | AirtableSyncService (98 lines) | AirtableService (1071 lines) | AirtableConfigService (200 lines) |
|----------------|-------------------------------|------------------------------|----------------------------------|
| CRUD Operations | ✅ Create/Update | ✅ Full CRUD + batch | ❌ |
| Deduplication | ✅ canonicalKey | ❌ Similarity-based | ❌ |
| Schema Inspection | ❌ | ✅ getFieldSchema | ❌ |
| Field Mapping | ❌ Static | ✅ Dynamic | ❌ |
| Config Management | ❌ | ❌ | ✅ Multi-config |

**#LCL_EXPORT_CRITICAL:** Three main integration contracts:
1. `AirtableSyncService.syncPackages(pkgs[])` - Bulk sync with deduplication
2. `AirtableService.findSimilarRecords(pkg)` - Used by ComparisonView  
3. `AirtableConfigService.getActiveConfig()` - Connection credentials

**#POISON_PATH:** ComparisonView bypasses AirtableSyncService and calls AirtableService directly, skipping canonicalKey deduplication logic.

---

## 2. Schema Migration Status: 80% Complete

### Current State

**Legacy Format (Deprecated):**
```typescript
year1Interest: 2.75
year1InterestType: "Fixed"
```

**Structured Format (Target):**
```typescript
year1: "RATE%Fixed: 2.75%"
year2: "RATE%3M SORA: 3.25%Spread: 0.500%"
```

### Completed ✅

- MortgagePackage interface with @deprecated markers
- NormalizationService outputs both formats
- PackageMapper handles both
- Zod validation for structured format

### Incomplete ❌

- #PLAN_UNCERTAINTY: Parser output needs audit (RuleBasedParser, LLMParser, HybridParser)
- No validation layer to reject legacy-only packages
- Airtable records not migrated
- No legacy removal timeline

### NormalizationService Issues

**Current Regex (line 250):**
```typescript
const match = interestType.match(/(1M|3M)\s+SORA\s*\+\s*([\d.]+)%/i)
```

**Problems:**
- ❌ Doesn't handle negative spreads: "3M SORA - 0.3%"
- ❌ Doesn't handle Board Rate (BR) packages

**Fix:**
```typescript
const match = interestType.match(/(1M|3M)\s+SORA\s*([+-])\s*([\d.]+)%/i)
```

---

## 3. CanonicalKey Deduplication Issues

### Key Format
`<maskedBank>|<packageName>|<propertyTypes>|<purposes>|<tier>`

Example: `D*****S|2-Yrs Fixed|HDB+Private|New+Refinancing|300000`

### Critical Issues

**Issue 1: Schema Field Mismatch**
```typescript
// KeyBuilder.ts line 64
parts.push(maskBankName(pkg.bankName || ''))  // ❌ Uses legacy field

// Should be:
parts.push(maskBankName(pkg.bank || pkg.bankName || ''))  // ✅
```

**Issue 2: Tier Snapping Collision**
```typescript
snapToTier(299999) → 300000
snapToTier(300001) → 300000  // ⚠️ COLLISION RISK
```

**Issue 3: No Auto-Generation**
```typescript
// AirtableSyncService.ts line 74
const key = pkg.canonicalKey
if (!key) {
  console.warn('Package missing canonicalKey, skipping')  // ❌ Skips package
}

// Should:
const key = pkg.canonicalKey || buildCanonicalKey(pkg)
```

**#PLAN_UNCERTAINTY:** No corpus-wide uniqueness test exists

---

## 4. Conflict Resolution Strategy

### Current BUC Logic (Naive)

```typescript
if (pkg.propertyCategory?.includes('BUC')) {
  // Only checks remarks/additionalInfo
  if (pkg.remarks !== existing.fields.remarks) {
    await this.updateRecord(...)
  }
}
```

**#FIXED_FRAMING:** Assumes BUC only changes in remarks

**Problems:**
1. ❌ Doesn't detect SORA benchmark rate changes
2. ❌ String equality doesn't handle whitespace
3. ❌ No field-level diff

### Recommended Rules

**Rule 1: BUC Rate Change Detection**
```typescript
function detectBUCRateChange(newPkg, existing): boolean {
  const newRates = extractSORAComponents(newPkg)
  const existingRates = extractSORAComponents(existing.fields)
  return newRates.benchmark !== existingRates.benchmark
}
```

**Rule 2: Confidence-Based Matching**
```typescript
if (similarity < 0.85) {
  return 'manual_review'
}
```

---

## 5. Service Consolidation Recommendation

### Option B: Two-Tier Architecture (RECOMMENDED)

**#PATH_DECISION:** Clean separation with testability

```
┌─────────────────────────────┐
│   AirtableClient (~300L)    │  Low-level API
├─────────────────────────────┤
│ - CRUD, batch, query        │
│ - Error handling, retries   │
│ - Rate limiting             │
└─────────────────────────────┘
        ▲           ▲
        │           │
   ┌────┴───┐  ┌───┴────┐
   │SyncSvc │  │SchemaSvc│
   │~400L   │  │~300L   │
   └────────┘  └────────┘
```

**Benefits:**
- Each service < 500 lines
- Clear API vs business logic separation
- Easy to test independently

**Migration Path:**
1. Extract AirtableClient from AirtableService
2. Update AirtableSyncService to use AirtableClient
3. Extract SchemaService
4. Migrate ConfigService to Chrome storage

**File Structure:**
```
src/services/airtable/
├── AirtableClient.ts
├── SyncService.ts
├── SchemaService.ts
├── ConfigService.ts
├── __tests__/
└── index.ts
```

**#POISON_PATH:** Single unified service creates 1500+ line monolith

---

## 6. Action Plan

### Phase 1: Foundation (Week 1-2) - CRITICAL

- [ ] Update KeyBuilder to use new schema fields
- [ ] Add canonicalKey auto-generation
- [ ] Create corpus-wide uniqueness test
- [ ] Audit parser outputs for structured format
- [ ] Fix NormalizationService regex

### Phase 2: Service Consolidation (Week 3-4) - HIGH

- [ ] Extract AirtableClient
- [ ] Refactor AirtableSyncService
- [ ] Create SchemaService
- [ ] Update ComparisonView
- [ ] Add integration tests

### Phase 3: Conflict Resolution (Week 5) - MEDIUM

- [ ] Implement field-level diffing
- [ ] Add BUC rate change detection
- [ ] Create conflict resolution rules
- [ ] Add confidence scoring

### Phase 4: Schema Migration (Week 6) - MEDIUM

- [ ] Create migration script
- [ ] Run on staging
- [ ] Add validation layer
- [ ] Document rollback plan

---

## 7. Risk Assessment

**Risk 1: CanonicalKey Collisions**
- Probability: Medium | Impact: High
- Mitigation: Corpus-wide tests + validation

**Risk 2: Schema Migration Breaking**
- Probability: High | Impact: High  
- Mitigation: 6-month backward compatibility

**Risk 3: Service Refactor Regression**
- Probability: Medium | Impact: Medium
- Mitigation: Integration tests, gradual migration

---

## File Reference

**Services:**
- AirtableSyncService.ts (98 lines)
- AirtableService.ts (1071 lines)
- AirtableConfigService.ts (200 lines)
- NormalizationService.ts (286 lines)
- FieldMappingService.ts (378 lines)

**Utilities:**
- KeyBuilder.ts (89 lines)
- types.ts (460 lines)

**Components:**
- ComparisonView.tsx (746 lines)

---

**END OF PLAN**
"""

os.makedirs('docs/completion_drive_plans', exist_ok=True)
with open('docs/completion_drive_plans/airtable_integration_architecture.md', 'w', encoding='utf-8') as f:
    f.write(content)

print('✅ Architecture plan created')
print('📄 docs/completion_drive_plans/airtable_integration_architecture.md')
