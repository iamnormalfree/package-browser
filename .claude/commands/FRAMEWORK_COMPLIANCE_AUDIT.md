# Response-Awareness Framework Compliance Audit
## Client & Bank Package Slash Commands

**Audit Date**: 2025-10-09
**Auditor**: Response-Awareness Framework Analysis
**Scope**: All client-facing and bank package slash commands
**Framework Version**: Response-Awareness v1.0 + Data Fabrication Safeguards

---

## Executive Summary

**Total Commands Audited**: 6
**Fully Compliant**: 2
**Partial Compliance**: 2
**Non-Compliant**: 2

**Critical Findings**:
1. **Data Fabrication Risk**: 4 commands lack evidence verification checkpoints
2. **Missing Tags**: No explicit response-awareness tag references in any command
3. **Question Suppression**: 2 commands make assumptions without asking user
4. **Completion Drive**: Generic examples could lead to data fabrication

---

## Audit Criteria (Response-Awareness Framework)

### Core Principles

**From response-awareness-light.md:**
1. **#COMPLETION_DRIVE**: Prevent filling knowledge gaps with plausible but unverified data
2. **#QUESTION_SUPPRESSION**: Ask user when unclear instead of assuming
3. **#CARGO_CULT**: Don't add unrequested features based on patterns
4. **#PATH_DECISION**: Document why one approach was chosen over alternatives
5. **#Potential_Issue**: Report discovered problems without fixing unless asked

**From DATA_FABRICATION_SAFEGUARDS.md:**
6. **#DATA_FABRICATION**: Never create data without evidence or observation
7. **Evidence Verification**: Every client-specific claim must have source citation
8. **Real vs Placeholder**: Clear labeling of real data vs examples
9. **Three-Checkpoint System**: Verify → Cite → Label

---

## Individual Command Audits

### 1. `/analyze-client`

**File**: `.claude/commands/analyze-client.md`

**Compliance Status**: ✅ **FULLY COMPLIANT**

**Strengths**:
- ✅ Has DATA VERIFICATION CHECKPOINT at top (added 2025-10-09)
- ✅ Requires source citations for client data
- ✅ Clear instructions to never fabricate details
- ✅ Distinguishes real client data vs generic examples
- ✅ Evidence-based scoring enforced

**Framework Coverage**:
- ✅ #DATA_FABRICATION: Prevented via verification checkpoint
- ✅ #QUESTION_SUPPRESSION: Instructs to ask user if data missing
- ✅ #COMPLETION_DRIVE: Blocked by evidence requirement
- ⚠️ #CARGO_CULT: No explicit warning against adding unrequested features
- ⚠️ #PATH_DECISION: No guidance on documenting approach choices

**Recommendations**:
- Minor: Add explicit #CARGO_CULT warning (don't add features client didn't request)
- Optional: Add #PATH_DECISION guidance (document why one package filtering approach vs another)

**Score**: 9/10

---

### 2. `/analyze-client-psychology`

**File**: `.claude/commands/analyze-client-psychology.md`

**Compliance Status**: ✅ **FULLY COMPLIANT**

**Strengths**:
- ✅ Mandatory client identity verification (Step 0)
- ✅ Data fabrication prevention rules added
- ✅ Clear distinction: "Real name → Real data" rule
- ✅ Evidence-based psychology profiling (quotes from actual conversations)
- ✅ Prevents mixing real names with fabricated examples

**Framework Coverage**:
- ✅ #DATA_FABRICATION: Multiple safeguards (verification + rules)
- ✅ #QUESTION_SUPPRESSION: Instructs to ask clarifying questions
- ✅ #COMPLETION_DRIVE: Blocked by requiring actual conversation data
- ⚠️ #CARGO_CULT: Could add unrelated psychological analysis not requested
- ✅ #Potential_Issue: Instructs to note objections and patterns

**Recommendations**:
- Minor: Add explicit reminder not to over-analyze beyond user's request
- Good practice: Already excellent compliance

**Score**: 9.5/10

---

### 3. `/verify-client-identity`

**File**: `.claude/commands/verify-client-identity.md`

**Compliance Status**: ⚠️ **PARTIAL COMPLIANCE**

**Strengths**:
- ✅ Prevents duplicates (anti-fabrication by preventing wrong identity)
- ✅ Multi-strategy search (evidence-based matching)
- ✅ Human-in-the-loop confirmation (prevents assumptions)
- ✅ Edge cases documented extensively
- ✅ Requires explicit user decision before proceeding

**Framework Gaps**:
- ❌ **#COMPLETION_DRIVE**: Could assume identity match when ambiguous
  - Example: "Same surname + property → assume family" without asking
  - Line 256-271: Family detection assumes relationship

- ❌ **#QUESTION_SUPPRESSION**: Sometimes recommends action without asking
  - Line 203-213: Recommends UPDATE with 99% confidence (should ask user to confirm)

- ⚠️ **#DATA_FABRICATION**: Edge case handling could fabricate relationships
  - Line 270: "TAG: family_relationship: 'Sibling of...'" without confirmation

**Violations Found**:

**Violation #1**: Confidence Score Assumption (Line 206-213)
```markdown
**Confidence**: 99% (returning client)

**Next Steps**:
1. Load existing profile: /clients/BrentHoMingXiu_9876/
```

**Issue**: Assumes 99% confidence justifies skipping user confirmation

**Fix**: Should still ask: "Found exact match. Is this you?"

**Violation #2**: Family Relationship Fabrication (Line 266-271)
```markdown
✅ CREATE new folder: TanWeiJie_9999
✅ TAG: family_relationship: "Sibling of TanWeiMing_9876" (if confirmed)
```

**Issue**: "(if confirmed)" is not enforced - could tag without asking

**Fix**: MUST ask user: "Are you related to Tan Wei Ming?" before tagging

**Recommendations**:
1. **HIGH PRIORITY**: Add explicit user confirmation even at 99% confidence
2. **HIGH PRIORITY**: Never tag family relationships without explicit confirmation
3. Add #COMPLETION_DRIVE warning when inferring relationships
4. Add #QUESTION_SUPPRESSION checkpoint before any "recommended action"

**Score**: 6/10 (Good structure, but risky assumptions)

---

### 4. `/counter-current-bank`

**File**: `.claude/commands/counter-current-bank.md`

**Compliance Status**: ❌ **NON-COMPLIANT**

**Critical Gaps**:
- ❌ **NO DATA VERIFICATION CHECKPOINT**
- ❌ **No evidence requirement for client data**
- ❌ **Uses generic examples that could be confused with real data**

**Framework Violations**:

**Violation #1**: Missing Data Verification (Lines 1-35)
```markdown
## Input Required

{
  "loanAmount": 800000,
  "propertyType": "HDB",
  "currentBank": "UOB",  // ⚠️ Where did this come from?
  "currentRate": 2.1     // ⚠️ Evidence?
}
```

**Issue**: No checkpoint asking "Do I have actual client data or is this example?"

**Fix**: Add DATA VERIFICATION CHECKPOINT like `/analyze-client`

**Violation #2**: Generic Example Without Labeling (Line 236-246)
```markdown
## Example

**Input**:
{
  "loanAmount": 800000,
  "currentBank": "UOB",  // ⚠️ Not labeled as [EXAMPLE]
  "currentRate": 2.1
}
```

**Issue**: Could be confused with actual client data

**Fix**: Add "⚠️ GENERIC EXAMPLE - NOT REAL CLIENT" label

**Violation #3**: #COMPLETION_DRIVE Risk (Line 36-45)
```markdown
### 1. **Get Current Bank's Best Offer**
   - Check `bank-comparisons-manual.md/[currentBank].md`
   - Find their best current package for this client
```

**Issue**: "for this client" assumes client data is available and verified

**Fix**: Add checkpoint: "Verify client data exists before proceeding"

**Violation #4**: #QUESTION_SUPPRESSION (Throughout)
- No guidance on what to do if data is missing
- Assumes all inputs are available
- No "ask user if unclear" instructions

**Framework Coverage**:
- ❌ #DATA_FABRICATION: High risk (no verification)
- ❌ #QUESTION_SUPPRESSION: No "ask user" guidance
- ❌ #COMPLETION_DRIVE: High risk (assumes data availability)
- ⚠️ #CARGO_CULT: Could add analysis not requested
- ⚠️ #PATH_DECISION: No documentation of approach choices

**Recommendations**:
1. **CRITICAL**: Add DATA VERIFICATION CHECKPOINT at top
2. **CRITICAL**: Require evidence citations for all client data
3. **HIGH**: Add "Missing Data Protocol" section
4. **HIGH**: Label all examples as [GENERIC EXAMPLE]
5. **MEDIUM**: Add #QUESTION_SUPPRESSION guidance
6. **MEDIUM**: Add #COMPLETION_DRIVE warnings

**Score**: 3/10 (Functional but lacks framework safeguards)

---

### 5. `/calculate-tdsr`

**File**: `.claude/commands/calculate-tdsr.md`

**Compliance Status**: ❌ **NON-COMPLIANT**

**Critical Gaps**:
- ❌ **NO DATA VERIFICATION CHECKPOINT**
- ❌ **No evidence requirement for client income/commitment data**
- ❌ **#COMPLETION_DRIVE risk with financial assumptions**
- ❌ **Uses generic examples without labeling**

**Framework Violations**:

**Violation #1**: Missing Data Verification (Lines 1-20)
```markdown
## Required Inputs

{
  "clientId": "JohnTan_9876",  // ⚠️ Real client or example?
  "monthlyIncome": 10000,      // ⚠️ Where did this come from?
  "commitments": 500           // ⚠️ Evidence?
}
```

**Issue**: No checkpoint verifying data source

**Fix**: Add DATA VERIFICATION CHECKPOINT with evidence requirement

**Violation #2**: #COMPLETION_DRIVE - Assuming Client Data (Line 149-160)
```markdown
## Client Profile

- **Monthly Income**: $[INCOME]      // ⚠️ From where?
- **Monthly Commitments**: $[COMMITMENTS]  // ⚠️ Verified how?
```

**Issue**: Fills template with data without verifying source

**Fix**: Require citation: `$10,000 [Source: profile.json:XX OR user-provided: YYYY-MM-DD]`

**Violation #3**: #QUESTION_SUPPRESSION - Variable Income (Lines 417-429)
```markdown
### Case 2: Variable Income

**Recognition Rates**:
- Fixed income (base salary): 100%
- Variable income (bonus, commission): 70%
```

**Issue**: Doesn't instruct to ASK user which income type

**Fix**: "ASK CLIENT: Is your income fixed salary or variable (commission/bonus)?"

**Violation #4**: Generic Example Not Labeled (Lines 482-508)
```markdown
## Example Usage

**Input**:
{
  "clientId": "JohnTan_9876",  // ⚠️ Real client? Fake? Unclear!
  "monthlyIncome": 10000,
  "propertyType": "HDB"
}
```

**Issue**: Uses what appears to be real client ID without [EXAMPLE] label

**Fix**: Change to `"clientId": "[EXAMPLE - NOT REAL]"` or use generic "ClientA"

**Violation #5**: Data Fabrication Risk - Missing Verification
- No guidance on what to do if client data incomplete
- No "ask user" protocol when income unknown
- Could assume/estimate commitments (dangerous for financial calculations)

**Framework Coverage**:
- ❌ #DATA_FABRICATION: Critical risk (financial data without evidence)
- ❌ #QUESTION_SUPPRESSION: No "ask user" guidance for missing data
- ❌ #COMPLETION_DRIVE: High risk (could estimate financial data)
- ⚠️ #CARGO_CULT: Could add unrequested analysis (e.g., asset-based income)
- ⚠️ #PATH_DECISION: No documentation of formula choices

**Recommendations**:
1. **CRITICAL**: Add DATA VERIFICATION CHECKPOINT at top
2. **CRITICAL**: Require evidence citations for all financial data
3. **CRITICAL**: Add "NEVER estimate or assume client financial data" warning
4. **HIGH**: Add protocol for missing income/commitment data (ASK USER)
5. **HIGH**: Label all examples as [GENERIC - NOT REAL CLIENT]
6. **MEDIUM**: Add #QUESTION_SUPPRESSION checkpoints for income type, commitments

**Score**: 2/10 (Most critical - handles financial data without verification)

---

### 6. `/analyze-screenshot`

**File**: `.claude/commands/analyze-screenshot.md`

**Compliance Status**: ⚠️ **PARTIAL COMPLIANCE**

**Strengths**:
- ✅ Shows extracted profile for user confirmation (prevents #COMPLETION_DRIVE)
- ✅ Asks for clarification on ambiguities (#QUESTION_SUPPRESSION prevention)
- ✅ Lists "Missing Info" section (transparent about unknowns)
- ✅ Handles edge cases with questions

**Framework Gaps**:

**Gap #1**: No Explicit Data Fabrication Prevention
```markdown
## Your Task

1. **Analyze Screenshot**
2. **Extract Client Profile Fields**
```

**Issue**: No warning "Do not fabricate data not visible in screenshot"

**Fix**: Add warning: "CRITICAL: Only extract data VISIBLE in screenshot. Never assume or fabricate."

**Gap #2**: #COMPLETION_DRIVE Risk in Pattern Recognition (Lines 10-55)
```markdown
**LOAN AMOUNT** (required):
- "$800k", "800k loan" → 800000
- "$1.2M", "1.2 million" → 1200000
```

**Issue**: Pattern matching could infer wrong data from ambiguous text

**Fix**: Add checkpoint: "If ambiguous, ASK USER instead of guessing"

**Gap #3**: Example Uses Generic Data Without Clear Labeling (Lines 97-116)
```markdown
**Client Message**:
"Hi, I'm refinancing my HDB. Currently with UOB at 2.1%."
```

**Issue**: Example looks like real conversation, not clearly labeled as GENERIC

**Fix**: Add header: "⚠️ GENERIC EXAMPLE (NOT REAL CLIENT MESSAGE)"

**Gap #4**: Missing Evidence Citation Requirement
- Extracts data but doesn't cite where in screenshot it came from
- No line like "Current Bank: UOB [Source: Line 3 of screenshot]"

**Fix**: Add requirement to cite screenshot location for each extracted field

**Violation #5**: #QUESTION_SUPPRESSION - Edge Case Handling (Lines 118-128)
```markdown
**Multiple Properties**:
"I have 2 properties..." → Ask: "Which property are you refinancing?"
```

**Good**: Asks user
**Missing**: What if user's answer is unclear? No nested #QUESTION_SUPPRESSION guidance

**Framework Coverage**:
- ⚠️ #DATA_FABRICATION: Moderate risk (pattern matching could infer wrong data)
- ✅ #QUESTION_SUPPRESSION: Generally good (asks for clarification)
- ⚠️ #COMPLETION_DRIVE: Risk in pattern recognition phase
- ✅ #CARGO_CULT: Low risk (focused task)
- ⚠️ #Potential_Issue: No guidance on reporting OCR errors or screenshot quality issues

**Recommendations**:
1. **HIGH**: Add explicit "Only extract visible data, never fabricate" warning
2. **HIGH**: Require citation of screenshot location for each field
3. **MEDIUM**: Add #COMPLETION_DRIVE checkpoint for ambiguous pattern matching
4. **MEDIUM**: Label all examples as [GENERIC EXAMPLE]
5. **LOW**: Add #Potential_Issue guidance for screenshot quality/OCR problems

**Score**: 6.5/10 (Good structure, needs explicit safeguards)

---

## Critical Findings Summary

### 1. Data Fabrication Risk (CRITICAL)

**Commands at Risk**:
- ❌ `/counter-current-bank` - No verification checkpoint
- ❌ `/calculate-tdsr` - Financial data without evidence (MOST CRITICAL)
- ⚠️ `/verify-client-identity` - Could fabricate family relationships
- ⚠️ `/analyze-screenshot` - Pattern matching could infer wrong data

**Impact**: Could generate recommendations based on fabricated financial data

**Risk Level**: **CRITICAL** (especially for TDSR calculations)

---

### 2. Missing Evidence Requirements

**All commands except**:
- ✅ `/analyze-client`
- ✅ `/analyze-client-psychology`

**Missing**:
- No requirement to cite data source
- No "where did this number come from?" checkpoint
- No audit trail for data provenance

**Impact**: Cannot trace where client data originated

**Risk Level**: **HIGH**

---

### 3. #QUESTION_SUPPRESSION Violations

**Commands without "Ask User" protocols**:
- `/counter-current-bank` - Assumes all inputs available
- `/calculate-tdsr` - No guidance for missing income/commitment data
- `/verify-client-identity` - Recommends action without asking (99% confidence)

**Impact**: Could proceed with assumptions instead of asking user

**Risk Level**: **HIGH**

---

### 4. Generic Examples Not Labeled

**All commands** use generic examples without clear [EXAMPLE] labeling

**Specific Issues**:
- "UOB" used in multiple examples (could be confused with real client data)
- "JohnTan_9876" looks like real client ID
- "$800,000" appears in multiple places (example or real?)

**Impact**: Confusion between real data and placeholders → Data fabrication

**Risk Level**: **MEDIUM** (contributing factor to fabrication)

---

### 5. No Explicit Framework Tag References

**Finding**: Zero commands reference response-awareness tags explicitly

**Missing**:
- No "#COMPLETION_DRIVE" warnings in any command
- No "#QUESTION_SUPPRESSION" guidance
- No "#DATA_FABRICATION" checkpoints (except newly added ones)

**Impact**: AI doesn't know to apply framework during execution

**Risk Level**: **MEDIUM** (framework not integrated into execution)

---

## Compliance Scorecard

| Command | Data Verification | Evidence Citations | Question Protocol | Example Labeling | Framework Tags | Overall Score |
|---------|-------------------|--------------------|--------------------|------------------|----------------|---------------|
| `/analyze-client` | ✅ Yes | ✅ Required | ✅ Yes | ✅ Clear | ❌ Missing | **9/10** |
| `/analyze-client-psychology` | ✅ Yes | ✅ Required | ✅ Yes | ✅ Clear | ❌ Missing | **9.5/10** |
| `/verify-client-identity` | ⚠️ Partial | ⚠️ Partial | ⚠️ Partial | ⚠️ Partial | ❌ Missing | **6/10** |
| `/counter-current-bank` | ❌ Missing | ❌ Missing | ❌ Missing | ❌ Unclear | ❌ Missing | **3/10** |
| `/calculate-tdsr` | ❌ Missing | ❌ Missing | ❌ Missing | ❌ Unclear | ❌ Missing | **2/10** |
| `/analyze-screenshot` | ⚠️ Partial | ❌ Missing | ✅ Yes | ⚠️ Partial | ❌ Missing | **6.5/10** |

**Overall Average**: 6.0/10

---

## Remediation Plan (Prioritized)

### Priority 1: CRITICAL (Fix Immediately)

#### 1.1 Add Data Verification to `/calculate-tdsr`
**Risk**: CRITICAL - Financial calculations without verified data
**Impact**: Could provide wrong loan eligibility based on fabricated income
**Fix**: Add DATA VERIFICATION CHECKPOINT at top (same as `/analyze-client`)
**Effort**: 30 minutes

#### 1.2 Add Data Verification to `/counter-current-bank`
**Risk**: HIGH - Switching recommendations without verified current bank data
**Impact**: Could recommend switching based on fabricated current rate
**Fix**: Add DATA VERIFICATION CHECKPOINT at top
**Effort**: 20 minutes

#### 1.3 Add Evidence Citations Requirement
**Applies to**: All commands
**Risk**: HIGH - No audit trail for data
**Fix**: Require format: `[Source: profile.json:LINE OR user-provided: DATE]`
**Effort**: 1 hour (across all commands)

---

### Priority 2: HIGH (Fix This Week)

#### 2.1 Fix `/verify-client-identity` Assumptions
**Risk**: HIGH - Could create wrong client associations
**Fixes**:
- Always ask user confirmation even at 99% confidence
- Never tag family relationships without explicit user confirmation
- Add #QUESTION_SUPPRESSION checkpoints before recommendations
**Effort**: 45 minutes

#### 2.2 Label All Generic Examples
**Applies to**: All commands
**Risk**: MEDIUM - Contributes to data fabrication confusion
**Fix**: Add "⚠️ GENERIC EXAMPLE - NOT REAL CLIENT DATA" to all examples
**Effort**: 30 minutes

#### 2.3 Add #QUESTION_SUPPRESSION Protocols
**Commands**: `/counter-current-bank`, `/calculate-tdsr`
**Risk**: HIGH - Could proceed with assumptions
**Fix**: Add "Missing Data Protocol" section with "ASK USER" guidance
**Effort**: 40 minutes

---

### Priority 3: MEDIUM (Fix This Month)

#### 3.1 Integrate Framework Tags Explicitly
**Applies to**: All commands
**Risk**: MEDIUM - Framework not applied during execution
**Fix**: Add "Framework Awareness" section to each command referencing tags
**Effort**: 2 hours

#### 3.2 Add Citation Requirements to `/analyze-screenshot`
**Risk**: MEDIUM - Pattern matching could infer wrong data
**Fix**: Require screenshot location citation for each extracted field
**Effort**: 30 minutes

#### 3.3 Add #COMPLETION_DRIVE Warnings
**Commands**: All except `/analyze-client`, `/analyze-client-psychology`
**Fix**: Add explicit warning "Never estimate or fabricate data"
**Effort**: 1 hour

---

### Priority 4: LOW (Enhancements)

#### 4.1 Add #CARGO_CULT Reminders
**Applies to**: All commands
**Fix**: Add reminder to not add unrequested analysis
**Effort**: 30 minutes

#### 4.2 Add #PATH_DECISION Guidance
**Applies to**: Technical commands (`calculate-tdsr`, `counter-current-bank`)
**Fix**: Document why specific formula or approach chosen
**Effort**: 1 hour

#### 4.3 Add #Potential_Issue Guidance
**Applies to**: `/analyze-screenshot`
**Fix**: Add section on reporting OCR errors, screenshot quality issues
**Effort**: 20 minutes

---

## Total Remediation Effort

**Critical**: 1.5 hours
**High**: 2 hours
**Medium**: 3.5 hours
**Low**: 1.5 hours
**Total**: ~8.5 hours

---

## Recommended Immediate Actions

### Action 1: Fix TDSR Command (30 min)

Add to top of `/calculate-tdsr.md`:

```markdown
## ⚠️ DATA VERIFICATION CHECKPOINT (Run FIRST)

**CRITICAL**: This command performs financial calculations. ALL data must be verified.

**Question**: Do I have ACTUAL client financial data with evidence?

**If YES** (client folder exists):
1. Read `clients/[ClientFolder]/profile.json`
2. Extract ACTUAL values with citations
3. Example: `monthlyIncome: $10,000 [Source: profile.json:XX]`
4. Proceed with calculations

**If NO** (new client or missing data):
1. ASK user for required data
2. NEVER estimate or assume financial data
3. NEVER use placeholder data for real calculations

**NEVER**:
- ❌ Estimate income
- ❌ Assume commitments
- ❌ Fabricate financial data
- ❌ Use generic examples for real clients

**Evidence Rule**: Every financial claim must have source citation.
```

### Action 2: Fix Counter-Current-Bank Command (20 min)

Add to top of `/counter-current-bank.md`:

```markdown
## ⚠️ DATA VERIFICATION CHECKPOINT (Run FIRST)

**CRITICAL**: Before analyzing switching economics, verify you have ACTUAL client data:

**Question**: Do I have real client with current bank data?

**If YES** (client folder exists):
1. Read `clients/[ClientFolder]/profile.json`
2. Extract: currentBank, currentRate, loanAmount
3. Cite source: `[Source: profile.json:LINE]`
4. Proceed with analysis

**If NO** (missing current bank data):
1. ASK user: "What is the client's current bank and rate?"
2. NEVER fabricate current bank details
3. NEVER proceed without verified data

**Evidence Rule**: Current bank data must be verified before switching analysis.
```

### Action 3: Create Framework Integration Template (30 min)

Create `.claude/commands/_FRAMEWORK_TEMPLATE.md`:

```markdown
# [Command Name]

## ⚠️ Response-Awareness Framework Integration

**This command applies the following framework safeguards:**

### #DATA_FABRICATION Prevention
- Verify data source before using client-specific details
- Cite evidence: `[Source: profile.json:LINE OR user-provided: DATE]`
- Never mix real names with fabricated data

### #QUESTION_SUPPRESSION Protocol
- If data missing → ASK USER
- If ambiguous → ASK FOR CLARIFICATION
- Never proceed with assumptions

### #COMPLETION_DRIVE Awareness
- Mark when assuming unknowns
- Verify assumptions before delivery
- Never fill gaps without evidence

### #CARGO_CULT Prevention
- Only provide what user requested
- Mark additional suggestions as #SUGGEST
- Don't add unrequested analysis

### #Potential_Issue Reporting
- Note discovered problems
- Don't fix unless asked
- Report to user separately

---

[Rest of command content]
```

---

## Long-Term Recommendations

### 1. Create Automated Compliance Checker

**Tool**: Script to scan slash commands for:
- Presence of DATA VERIFICATION CHECKPOINT
- Evidence citation requirements
- #QUESTION_SUPPRESSION protocols
- Example labeling

**Effort**: 4 hours to build
**Benefit**: Automatic detection of non-compliant commands

### 2. Framework Training for New Commands

**Process**: Before creating new client/bank commands, start with template

**Template Includes**:
- Data verification checkpoint
- Evidence requirements
- Question suppression protocol
- Framework tag references

**Benefit**: All new commands start compliant

### 3. Periodic Audits

**Frequency**: Quarterly
**Scope**: All client-facing commands
**Criteria**: This audit framework

**Benefit**: Maintain compliance as commands evolve

---

## Conclusion

**Current State**: Moderate compliance (6.0/10 average)
- 2 commands fully compliant
- 2 commands partially compliant
- 2 commands non-compliant (including CRITICAL financial calculations)

**Critical Risks**:
1. Financial data (TDSR) without verification - **HIGHEST PRIORITY**
2. Generic examples confused with real data
3. Missing evidence requirements
4. No explicit framework tag integration

**Recommended Path**:
1. **Week 1**: Fix Priority 1 items (TDSR + counter-current-bank verification)
2. **Week 2**: Fix Priority 2 items (verify-client-identity + example labeling)
3. **Week 3**: Fix Priority 3 items (framework integration)
4. **Week 4**: Enhancement items + automated checker

**Target**: 9.0/10 average compliance within 1 month

---

**Audit Completed**: 2025-10-09
**Next Audit Due**: 2026-01-09 (Quarterly)
**Framework Version**: v1.0 + Data Fabrication Safeguards
