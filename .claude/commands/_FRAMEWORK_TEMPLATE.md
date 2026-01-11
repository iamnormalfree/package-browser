# [Command Name] - Framework-Integrated Template

**Purpose**: [Brief description of what this command does]

---

## ⚠️ RESPONSE-AWARENESS FRAMEWORK INTEGRATION

**This command applies the following framework safeguards:**

### #DATA_FABRICATION Prevention

**Rule**: Never create data without evidence or observation

**Checkpoints**:
1. **Before using client-specific data**: Verify source exists
2. **Evidence citation required**: `[Source: profile.json:LINE]` or `[User-provided: DATE]`
3. **Real vs Placeholder**: Clear labeling
   - Real data: Must have citation
   - Examples: Must have `⚠️ GENERIC EXAMPLE - NOT REAL DATA` label
4. **Never mix**: Real client names with fabricated data

**Implementation**:
```
Do I have ACTUAL client data?

IF YES (client folder exists):
  → Read clients/[ClientFolder]/profile.json
  → Extract values with citations
  → Example: currentBank: "OCBC" [Source: profile.json:29]

IF NO (missing data):
  → ASK USER for required data
  → NEVER fabricate or assume
  → NEVER proceed without verified data
```

---

### #QUESTION_SUPPRESSION Protocol

**Rule**: Ask user when unclear instead of assuming

**When to ASK**:
- Data missing or incomplete
- Ambiguous requirements
- Multiple valid interpretations
- Edge cases requiring clarification

**How to ASK**:
```
Clear question format:
- State what's unclear
- Provide options if applicable
- Explain why clarification needed

Example:
"I need the client's current bank to analyze switching economics.

 What is their current bank?"
```

**NEVER**:
- ❌ Proceed with assumptions
- ❌ Estimate missing data
- ❌ Choose one interpretation without asking

---

### #COMPLETION_DRIVE Awareness

**Rule**: Mark when assuming unknowns, verify before delivery

**Detection**:
- "I'm assuming [X] exists based on..."
- "Likely [Y] given the pattern..."
- Filling gaps with plausible content

**Action**:
```python
# Mark assumption explicitly
# #COMPLETION_DRIVE: Assuming utils.format_date() exists
result = utils.format_date(timestamp)

# Verify during review
# Check assumption is correct
```

**Verification**:
- Check all assumptions before delivery
- Remove assumption if incorrect
- Ask user if cannot verify

---

### #CARGO_CULT Prevention

**Rule**: Only provide what user requested

**Detection**:
- Adding features user didn't ask for
- Pattern-driven additions ("this usually has...")
- Unrequested analysis or calculations

**Action**:
- Mark as `#SUGGEST` if beyond scope
- Explain why suggesting (don't auto-add)
- Let user decide if they want it

**Example**:
```
User asked: "Calculate TDSR"

DON'T automatically add:
- MSR calculations (unless HDB property)
- Co-borrower analysis (unless mentioned)
- Asset-based income (unless mentioned)

DO suggest IF relevant:
"#SUGGEST: Client is self-employed. Want asset-based income calculation?"
```

---

### #Potential_Issue Reporting

**Rule**: Report discovered problems, don't fix unless asked

**When discovered**:
- Deprecated APIs in adjacent code
- Data quality issues
- Inconsistencies in profile
- OCR errors in screenshots

**How to report**:
```
# #Potential_Issue: Found deprecated API in utils.js:45
# User might want to address separately

Report to user:
"Note: While working on this, I noticed [ISSUE].
 This doesn't affect current task but may need attention."
```

**NEVER**:
- ❌ Fix unrelated issues without asking
- ❌ Expand scope beyond request
- ❌ Silently ignore discovered problems

---

## DATA VERIFICATION CHECKPOINT (If Applicable)

**For commands that use client data:**

### Question: Do I have ACTUAL client data with evidence?

**If YES** (client folder exists):
1. Read `clients/[ClientFolder]/profile.json`
2. Extract ACTUAL values with source citations
3. Verify all required fields present
4. Proceed with command execution

**If NO** (new client or missing data):
1. **ASK USER** for required data
2. **NEVER** estimate or assume
3. **NEVER** use placeholder data for real operations
4. Wait for user to provide actual data

**NEVER**:
- ❌ Fabricate data to complete operation
- ❌ Assume values based on patterns
- ❌ Proceed with partial/incomplete data
- ❌ Use generic examples for real client operations

---

## EXAMPLE LABELING STANDARD

**All examples MUST be clearly labeled:**

### Generic Example Format:

```markdown
⚠️ **GENERIC EXAMPLE - NOT REAL CLIENT DATA**

**Input** (placeholder values):
{
  "clientId": "[EXAMPLE - NOT REAL CLIENT]",
  "loanAmount": 800000,  // [EXAMPLE VALUE]
  "propertyType": "HDB"  // [EXAMPLE VALUE]
}

**Output** (based on example values):
[Example output here]

---

**For ACTUAL client operations**: Load data from `clients/[ClientFolder]/profile.json` with evidence citations
```

### Real Client Data Format:

```markdown
**Client**: Justin Yang
**Source**: clients/JustinYang_0230/profile.json

**Data** (with citations):
- Current Bank: OCBC [Source: profile.json:29]
- Loan Amount: $1,154,857.89 [Source: profile.json:7]
- Property Type: Private Property [Source: profile.json:21]

**Evidence Trail**: All values verified from profile.json
```

---

## COMMAND IMPLEMENTATION

[Command-specific content goes here]

### Step 1: [First Step]

**Framework Check**:
- [ ] Data verification if client-specific
- [ ] Question suppression if unclear
- [ ] Completion drive awareness

### Step 2: [Second Step]

**Framework Check**:
- [ ] Evidence citations for all claims
- [ ] No unrequested features added
- [ ] Potential issues reported

### [Continue with command steps...]

---

## OUTPUT FORMAT

**With Evidence Citations**:

```markdown
[Command Output]

**Evidence Trail**:
- Field1: Value1 [Source: profile.json:XX]
- Field2: Value2 [User-provided: 2025-10-09]
- Field3: Value3 [Calculated from Field1 + Field2]

All values verified and cited above.
```

---

## ERROR HANDLING

**If data missing**:
- ASK user for data (#QUESTION_SUPPRESSION)
- Don't proceed with assumptions

**If calculations fail**:
- Report error clearly
- Don't fabricate results (#COMPLETION_DRIVE)

**If discovered issues**:
- Report to user (#Potential_Issue)
- Don't fix unless asked

---

## FRAMEWORK COMPLIANCE CHECKLIST

Before delivering output, verify:

- [ ] All client data has source citations
- [ ] No data fabricated or assumed
- [ ] Questions asked when unclear
- [ ] Only requested features provided
- [ ] Generic examples clearly labeled
- [ ] Potential issues reported
- [ ] No unrequested additions
- [ ] Evidence trail maintained

---

## USAGE EXAMPLES

### Example 1: With Actual Client Data

⚠️ **REAL CLIENT DATA**

```
Client: Justin Yang
Source: clients/JustinYang_0230/profile.json

[Command execution with real data, all cited]
```

### Example 2: Generic Example

⚠️ **GENERIC EXAMPLE - NOT REAL CLIENT DATA**

```
[Generic example with placeholder values, clearly labeled]
```

---

## FRAMEWORK VERSION

**Response-Awareness Framework**: v1.0
**Data Fabrication Safeguards**: Integrated (2025-10-09)
**Template Version**: 1.0

---

**Last Updated**: [DATE]
**Compliance Status**: Framework-Integrated
