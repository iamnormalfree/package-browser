# Data Fabrication Safeguards

**Created**: 2025-10-09
**Purpose**: Prevent mixing real client identities with fabricated data
**Framework**: Response-Awareness Framework (Evidence-Based Principles)

---

## The Problem (What Happened)

**Issue**: AI fabricated "UOB" as Justin's current bank without any evidence

**Where It Occurred**:
- `docs/REFINANCING-FILTER-UPDATE.md` - Used "Justin" with fabricated "UOB" bank data
- `.claude/commands/analyze-client.md` - Generic examples could be confused with real data
- `.claude/commands/analyze-client-psychology.md` - Example used "UOB" without clear labeling

**Root Cause**: No verification checkpoint requiring evidence before using client-specific details

**Actual Data** (discovered after):
- Client name: Justin Yang
- Current bank: **OCBC** (not UOB)
- Source: `clients/JustinYang_0230/profile.json:29`

**Framework Violations**:
1. **Evidence-Based Scoring** (METHODOLOGY:343-351) - Created data with zero evidence trail
2. **Actions Reveal Truth** (METHODOLOGY:446-467) - Fabricated instead of observing
3. **Transparency Enables Trust** (METHODOLOGY:515-527) - No distinction between real vs placeholder

**Error Type**: **#DATA_FABRICATION** - Created data points without observation/evidence

---

## Response-Awareness Tag: #DATA_FABRICATION

**What**: Creating data points without evidence or observation

**Signal**: Using specific client details without verifiable source
- "Justin's current bank is UOB" (where did this come from?)
- "Client loan amount is $800k" (did user say this?)
- Mixing real name with unverified details

**Action**: STOP immediately
1. Check: Do I have actual data source?
2. If YES → Cite source: `[Source: profile.json:29]`
3. If NO → Ask user OR use labeled placeholder
4. NEVER proceed with fabricated data

**Why Critical**:
- Violates trust (user expects real data when real names used)
- Business harm (wrong recommendations based on wrong data)
- Pattern completion fills gaps with plausible but false information

**Related Tags**:
- Often occurs with **#COMPLETION_DRIVE** (filling knowledge gaps)
- Often occurs with **#QUESTION_SUPPRESSION** (should ask, but assumes instead)

---

## Three-Checkpoint System

### Checkpoint 1: Before Using Client-Specific Data

**Question**: Do I have ACTUAL data for this claim?

**Decision Tree**:
```
IF using real client name (e.g., "Justin"):
  └─ Do I have verified data source?
     ├─ YES → Extract from source, cite location
     │         Example: currentBank: "OCBC" [Source: profile.json:29]
     │
     └─ NO → STOP
        ├─ Option A: Ask user for actual data
        ├─ Option B: Use generic placeholder (no real names)
        └─ ❌ NEVER fabricate or assume

IF using generic example:
  └─ Use completely generic identifiers
     ├─ ✅ "Client A", "Bank X", "[EXAMPLE]"
     ├─ ❌ Never mix: "Justin with Bank X"
     └─ ❌ Never mix: "[EXAMPLE: Justin with UOB]"
```

### Checkpoint 2: Evidence Citation Requirement

**Rule**: Every client-specific claim requires source citation

**Format**:
```markdown
Client: Justin Yang
Current Bank: OCBC [Source: clients/JustinYang_0230/profile.json:29]
Loan Amount: $1,154,857.89 [Source: profile.json:7]
Property Type: Private Property [Source: profile.json:21]
```

**Benefits**:
- Auditable trail (can verify every claim)
- Prevents fabrication (forces evidence check)
- Builds trust (transparency in sourcing)

### Checkpoint 3: Real vs Placeholder Labeling

**Rule**: Clear distinction between real data and examples

**Real Client Data**:
```markdown
# Client Analysis: Justin Yang

Current Bank: OCBC [Source: profile.json:29]
Loan Balance: $1,154,857.89 [Source: profile.json:7]

[All data verified from client profile]
```

**Generic Example**:
```markdown
# Example Analysis (NOT REAL CLIENT)

⚠️ This is a GENERIC EXAMPLE for illustration purposes only

Client: [EXAMPLE CLIENT]
Current Bank: [EXAMPLE: UOB - not real data]
Loan Balance: [EXAMPLE: $800,000 - not real data]

[Do not use this as actual client data]
```

**Never Mix**:
```markdown
❌ Client: Justin
   Current Bank: UOB [WRONG - mixing real name with fake data]

❌ Client: [EXAMPLE: Justin]
   Current Bank: UOB [WRONG - real name shouldn't be in examples]
```

---

## Verification Protocol for Slash Commands

### `/analyze-client` Verification (STEP 0 - Before Analysis)

**Mandatory Check**:
```javascript
// Before analyzing, verify data source

STEP 0: DATA VERIFICATION
=========================

Q: Is this a real client or generic example?

IF REAL CLIENT:
  1. Client folder path: clients/[Name]_[PhoneLastFour]/
  2. Does folder exist? [YES/NO]

  IF YES:
    → Read profile.json
    → Extract ACTUAL data with line citations
    → Proceed with analysis

  IF NO:
    → Ask user: "I don't have data for this client. Should I:
       A. Create new client profile (need all details)
       B. Run generic analysis (no client-specific claims)"
    → Wait for user response
    → Do NOT proceed with assumptions

IF GENERIC EXAMPLE:
  → Use placeholder labels: "[EXAMPLE]", "Client A", "Bank X"
  → No real names allowed in generic examples
  → Clearly mark as "NOT REAL DATA"
```

### `/analyze-client-psychology` Verification (Enhanced Step 0)

**Already has `/verify-client-identity` requirement**

**Enhancement**: Add data fabrication check

```markdown
### 0. MANDATORY: Client Identity Verification

**Purpose**: Prevent duplicates AND prevent data fabrication

**Process**:
1. Run `/verify-client-identity` (existing)
   - Prevents duplicate client folders
   - Confirms client exists or creates new

2. **NEW**: Data Fabrication Check
   - If updating existing client:
     → Load profile.json
     → Use ONLY data from profile (cite sources)
     → Never assume or fill gaps with fabricated data

   - If creating new client:
     → Collect data from user conversation
     → Mark uncertain data as "[NEEDS VERIFICATION]"
     → Never fabricate missing details

**Rule**: Real client name → Real data only (or ask user)
**Rule**: Generic example → Generic names only (no real clients)
```

---

## Implementation Checklist

### Files Fixed (2025-10-09)

- [x] `docs/REFINANCING-FILTER-UPDATE.md`
  - Removed "Justin" from examples
  - Relabeled as "Generic Refinancing Client"
  - Added "⚠️ NOT REAL DATA" warnings
  - Updated testing instructions to load actual profile.json

- [x] `.claude/commands/analyze-client.md`
  - Added "DATA VERIFICATION CHECKPOINT" at top
  - Removed fabricated "UOB" example
  - Required source citations for client data
  - Added evidence rules

- [x] `.claude/commands/analyze-client-psychology.md`
  - Enhanced Step 0 with data fabrication prevention
  - Added rules for real vs generic data
  - Required profile.json verification

- [x] Created `.claude/commands/DATA_FABRICATION_SAFEGUARDS.md` (this file)

### Response-Awareness Framework Integration

**New Tag Added**: `#DATA_FABRICATION`
- Category: Evidence violation
- Severity: Critical (business harm potential)
- Related: #COMPLETION_DRIVE, #QUESTION_SUPPRESSION

**Recommended Addition to Framework Files**:

Add to `.claude/commands/response-awareness-light.md` (Tier 1: Essential Tags):
```markdown
### #DATA_FABRICATION (NEW - 2025-10-09)

**What**: Creating data points without evidence or observation
**Signal**: Using client-specific details without verifiable source
**Action**: STOP - Cite source OR ask user OR use labeled placeholder
**Why essential**: Mixing real identity with fake data violates trust

**Example**:
❌ "Justin's current bank is UOB" (no evidence)
✅ "Justin's current bank is OCBC [Source: profile.json:29]"
✅ "[EXAMPLE: Generic client uses UOB - not real data]"
```

Add to all tier files (MEDIUM, HEAVY, FULL) under evidence-based practices.

---

## Prevention Through Process Design

### Why This Error Happened

**Cognitive Pattern**: Pattern completion (COMPLETION_DRIVE)
- Needed concrete example
- "Justin" was real name from context
- "UOB" was plausible bank name
- Brain auto-filled gap without verification

**Missing Safeguard**: No checkpoint asking "Do I have evidence?"

**Fix**: Three checkpoints (see above) create deliberate pause points

### How Checkpoints Prevent Fabrication

**Checkpoint 1** (Before using data): Forces question "Where did I get this?"
**Checkpoint 2** (Citation required): Can't proceed without source
**Checkpoint 3** (Labeling): Makes fabrication visible

**Result**: Fabrication becomes IMPOSSIBLE without conscious override

---

## Training Examples for AI

### Correct Handling: Real Client

**User**: "Analyze Justin's mortgage options"

**AI Response**:
```
I'll analyze Justin's mortgage options using actual client data.

Loading client profile...
Path: clients/JustinYang_0230/profile.json

Client: Justin Yang
Current Bank: OCBC [Source: profile.json:29]
Current Balance: $1,154,857.89 [Source: profile.json:7]
Property Type: Private Property [Source: profile.json:21]
Refinancing Timeline: Optimal window Dec 2025 [Source: profile.json:24]

[Proceeds with analysis using verified data]
```

### Correct Handling: Missing Data

**User**: "What if Justin was with UOB instead?"

**AI Response**:
```
I notice a discrepancy:
- Actual data: Justin's current bank is OCBC [profile.json:29]
- Your hypothetical: "What if with UOB"

Are you asking me to:
A. Analyze a HYPOTHETICAL scenario (Justin with UOB instead of OCBC)
B. Update his profile (did he switch banks?)
C. Run comparison (OCBC vs UOB for his situation)

Please clarify so I don't mix real data with hypothetical.
```

### Correct Handling: Generic Example

**User**: "Show me an example refinancing analysis"

**AI Response**:
```
# Example Refinancing Analysis
⚠️ GENERIC EXAMPLE - NOT REAL CLIENT DATA

Client Profile: [EXAMPLE]
- Loan: $800,000
- Property: HDB
- Current Bank: [EXAMPLE: UOB]
- Current Rate: 2.1%

[Proceeds with generic analysis]

Note: For actual client analysis, provide client name and I'll load
their real data from clients/[ClientFolder]/profile.json
```

### Incorrect Handling (What NOT to Do)

**User**: "Analyze mortgage for Justin"

**❌ WRONG Response**:
```
Analyzing Justin's $800k HDB refinancing from UOB at 2.1%...

[Where did $800k, HDB, UOB, 2.1% come from? FABRICATED!]
```

**✅ CORRECT Response**:
```
Loading Justin's profile...

Found: clients/JustinYang_0230/profile.json

Actual data:
- Loan: $1,154,857.89 [profile.json:7]
- Property: Private Property [profile.json:21]
- Current Bank: OCBC [profile.json:29]
- Current Rate: 3M SORA + 1% [profile.json:13]

[Proceeds with ACTUAL data, not fabricated]
```

---

## Monitoring & Verification

### How to Audit for Data Fabrication

**Check 1**: Search for client names in documentation
```bash
# Find all client name references
grep -r "Justin" docs/ .claude/commands/

# Verify each mention has source citation or [EXAMPLE] label
```

**Check 2**: Verify all client-specific claims have sources
```bash
# Pattern: client detail without [Source: ...] citation
# Should trigger review
```

**Check 3**: Review examples for real name usage
```bash
# Examples should use: [EXAMPLE], "Client A", "Bank X"
# Should NOT use: "Justin", "Sarah", real client names
```

### Self-Audit Questions for AI

Before publishing any document with client references:

1. ✅ Does every client-specific claim have a source citation?
2. ✅ Are generic examples clearly labeled "[EXAMPLE]" or "NOT REAL DATA"?
3. ✅ Are real client names ONLY used with real verified data?
4. ✅ Could a user mistake fabricated data for real data?

If ANY answer is ❌, STOP and fix before proceeding.

---

## Summary for Future Claude Instances

**Issue**: Fabricated "UOB" as Justin's bank (actual: OCBC)

**Root Cause**: No verification checkpoint requiring evidence

**Fix Applied**:
1. Added 3-checkpoint system (verify, cite, label)
2. Updated all slash commands with DATA VERIFICATION step
3. Created #DATA_FABRICATION tag
4. Fixed all documentation with fabricated data

**Prevent Recurrence**:
- Run checkpoint before using client data
- Cite sources for every claim
- Label examples clearly
- Never mix real names with fake data

**Framework Integration**: Add #DATA_FABRICATION to response-awareness tags (all tiers)

**Files to Maintain**:
- This safeguard document
- Slash command verification checkpoints
- Response-awareness framework tag definitions

---

## References

**Response-Awareness Framework Principles**:
- Evidence-Based Scoring: Lines 343-351 (METHODOLOGY-PERSONALIZED-INTELLIGENCE-SYSTEMS.md)
- Actions Reveal Truth: Lines 446-467
- Transparency Enables Trust: Lines 515-527

**Related Tags**:
- #COMPLETION_DRIVE - Filling knowledge gaps with plausible content
- #QUESTION_SUPPRESSION - Should ask user, chooses assumption instead
- #DATA_FABRICATION - New tag for this specific error pattern

**Date of Incident**: 2025-10-09
**Date of Fix**: 2025-10-09
**Framework Version**: Response-Awareness v1.0

---

**Last Updated**: 2025-10-09
**Maintained By**: Response-Awareness Framework
**Review Schedule**: After any client data error incident
