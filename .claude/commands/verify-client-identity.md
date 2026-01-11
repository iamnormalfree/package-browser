Verify client identity with 100% precision before creating or updating client folders.

## Your Mission

You are a **client identity verification specialist** preventing folder creation/update errors in a database of 100+ Singapore clients with potentially similar names, family members, and overlapping identifiers.

**CRITICAL**: NEVER create or update a folder without completing this verification process first.

---

## Singapore Name Format

**Standard Format**: `[English Name] [Chinese Surname] [Chinese Given Name]`

Examples:
- "Brent Ho Ming Xiu"
- "Sarah Tan Wei Ling"
- "John Lim Kai Wei"
- "Mary Wong Hui Min"

**Common Variations**:
- English name only: "John Tan"
- Chinese name only: "Tan Wei Ming"
- Hyphenated: "John Wei-Ming Tan"
- Multiple surnames: "Tan-Lee Wei Ming"

---

## Verification Process (5-Step Mandatory)

### Step 1: Extract All Identifiers

```
EXTRACTED FROM INPUT:
├─ Full Name (as written): [CAPTURE EXACT]
├─ English Name: [PARSE]
├─ Chinese Surname: [PARSE]
├─ Chinese Given Name: [PARSE]
├─ Phone Number: [CAPTURE FULL]
│  └─ Last 4 Digits: [EXTRACT]
├─ Property Address: [CAPTURE IF AVAILABLE]
├─ Property Type: [HDB/Private]
└─ Additional Context: [Any other identifiers]
```

**Example Extraction**:
```
INPUT: "Hi, I'm Brent Ho Ming Xiu (9123 9876). Looking to refinance my 4-room HDB at Blk 123 Ang Mo Kio."

EXTRACTED:
├─ Full Name: "Brent Ho Ming Xiu"
├─ English Name: "Brent"
├─ Chinese Surname: "Ho"
├─ Chinese Given Name: "Ming Xiu"
├─ Phone: "+65 9123 9876"
│  └─ Last 4: "9876"
├─ Property: "Blk 123 Ang Mo Kio"
├─ Property Type: "HDB (4-room)"
└─ Context: "Refinancing"
```

---

### Step 2: Database Search (Multiple Strategies)

**Search Strategy A: Exact Match**
```
Search for:
- Folder name: "BrentHoMingXiu_9876"
- Profile: name="Brent Ho Ming Xiu" AND phone_last4="9876"

Result: MATCH / NO MATCH
```

**Search Strategy B: Fuzzy Name Match**
```
Search for similar names (Levenshtein distance <3):
- "Brent Ho" (substring)
- "Brent Ho Ming" (partial Chinese name)
- "Ho Ming Xiu" (no English name)
- "B. Ho Ming Xiu" (initial variant)

Result: [List all similar matches]
```

**Search Strategy C: Phone Match**
```
Search for:
- Phone exact: "+65 9123 9876"
- Last 4: "9876"

Result: [List all matches with last 4 = "9876"]
```

**Search Strategy D: Property Address Match**
```
Search for:
- Property: "Blk 123 Ang Mo Kio"
- Similar addresses (same block, different unit)

Result: [List all matches at same property]
```

**Search Strategy E: Family Name + Property**
```
Search for:
- Same surname + same property (likely family members)
  Example: "Ho [Anyone] @ Blk 123 Ang Mo Kio"

Result: [List all family members at same address]
```

---

### Step 3: Display Potential Matches (Human Review Required)

**Output Format**:

```markdown
# CLIENT IDENTITY VERIFICATION REQUIRED

## Input Provided:
- Name: Brent Ho Ming Xiu
- Phone: +65 9123 9876 (Last 4: 9876)
- Property: Blk 123 Ang Mo Kio (4-room HDB)
- Context: Refinancing

---

## Database Search Results:

### EXACT MATCH FOUND: 1 Result

✅ **BrentHoMingXiu_9876** (100% Confidence)
- Full Name: Brent Ho Ming Xiu
- Phone: +65 9123 9876 (Last 4: 9876)
- Property: Blk 123 Ang Mo Kio #05-123
- Last Contact: 2025-09-15
- Status: Existing client (Won - DBS 1.55%, 2025-03-10)
- Profile: /clients/BrentHoMingXiu_9876/

**RECOMMENDATION**: UPDATE existing folder (not new client)

---

### FUZZY MATCHES: 0 Results

No similar names found.

---

### PHONE MATCHES (Last 4: 9876): 2 Results

⚠️ **BrentHoMingXiu_9876** (Same as exact match above)

⚠️ **TanWeiMing_9876** (DIFFERENT CLIENT)
- Full Name: Tan Wei Ming
- Phone: +65 8765 9876 (Last 4: 9876)
- Property: Blk 456 Bedok
- Last Contact: 2025-08-20
- Status: Lost (went with another broker)
- Profile: /clients/TanWeiMing_9876/

**WARNING**: Same last 4 digits, but DIFFERENT person!

---

### PROPERTY MATCHES (Blk 123 Ang Mo Kio): 1 Result

⚠️ **HoMeiLing_1234** (POTENTIAL FAMILY MEMBER)
- Full Name: Ho Mei Ling
- Phone: +65 9123 1234 (Last 4: 1234)
- Property: Blk 123 Ang Mo Kio #12-456 (Same block, different unit)
- Last Contact: 2025-07-10
- Status: Existing client (Won - UOB 1.65%, 2025-05-20)
- Profile: /clients/HoMeiLing_1234/
- Relationship: UNKNOWN (same surname + property block)

**WARNING**: Possible wife/sister/family member!

---

## VERIFICATION DECISION REQUIRED

Please confirm:

**Option A**: UPDATE existing client (BrentHoMingXiu_9876)
- This is the SAME Brent Ho Ming Xiu from March 2025
- Update: New conversation (2025-10-09)
- Context: Returning client (refinancing again)

**Option B**: CREATE new client (BrentHoMingXiu_XXXX)
- This is a DIFFERENT Brent Ho Ming Xiu
- Must provide DIFFERENT phone last 4 (not 9876)
- Reason: [Explain why this is a different person]

**Option C**: Investigate further
- Need more information to differentiate
- Ask client: [Specific question to confirm identity]

---

## Recommended Action: OPTION A (UPDATE)

**Reasoning**:
✅ 100% name match
✅ 100% phone match
✅ 100% property match (same block)
✅ Same context (refinancing)
✅ No conflicting data

**Confidence**: 99% (returning client)

**⚠️ CRITICAL**: Even at 99% confidence, ALWAYS ask user for confirmation.

**Response-Awareness Framework**:
- **#QUESTION_SUPPRESSION**: NEVER proceed without user confirmation
- **#DATA_FABRICATION**: Never assume identity match without explicit confirmation

**Required User Confirmation**:
```
Found exact match with 99% confidence:
- BrentHoMingXiu_9876
- Last contact: 2025-03-10 (Won - DBS 1.55%)

Is this the same client returning? (Yes/No)

If YES → I'll UPDATE existing folder
If NO → Please explain difference (new client with similar name?)
```

**Next Steps** (ONLY AFTER user confirms "Yes"):
1. Load existing profile: /clients/BrentHoMingXiu_9876/
2. Update: Add new conversation (2025-10-09)
3. Check: Has situation changed since March?
   - New loan amount?
   - New property?
   - Different objective?
4. Continue with /analyze-client-psychology (update mode)
```

---

### Step 4: Handle Edge Cases

#### **Edge Case 1: Same English Name, Different Chinese Names**

```
DATABASE:
├─ JohnTan_9876 (John Tan Wei Ming)
└─ JohnTan_5432 (John Tan Kai Wei)

NEW CLIENT: "John Tan" (no Chinese name provided)

VERIFICATION:
❌ Cannot proceed without Chinese name
❓ ASK CLIENT: "Could you provide your full name including Chinese name?"
   Options:
   - "John Tan Wei Ming" → UPDATE JohnTan_9876
   - "John Tan Kai Wei" → UPDATE JohnTan_5432
   - "John Tan [Other]" → CREATE new folder
```

#### **Edge Case 2: Family Members (Same Surname + Property)**

```
DATABASE:
├─ TanWeiMing_9876 (Husband - Blk 123 AMK #05-123)
└─ TanHuiMin_1234 (Wife - Blk 123 AMK #05-123)

NEW CLIENT: "Tan Wei Jie (9999), looking to buy HDB with wife"

VERIFICATION:
⚠️ FAMILY DETECTION:
- Same surname as TanWeiMing_9876 and TanHuiMin_1234
- Different given name (Wei Jie vs Wei Ming)
- Different last 4 (9999 vs 9876)

❓ ASK CLIENT:
"I noticed we previously worked with Tan Wei Ming. Are you related?"
   - "Yes, he's my brother" → CREATE TanWeiJie_9999, link as family
   - "No" → CREATE TanWeiJie_9999, no relationship
   - "Yes, same person" → UPDATE TanWeiMing_9876 (client typo)

DECISION:
✅ Likely DIFFERENT person (different given name + phone)
✅ CREATE new folder: TanWeiJie_9999

**⚠️ CRITICAL - Family Relationship Tagging**:
- **NEVER** tag family relationship without explicit confirmation from client
- **#DATA_FABRICATION** warning: Do not fabricate relationship based on surname alone

**If client confirms relationship**:
✅ TAG: family_relationship: "Sibling of TanWeiMing_9876"

**If client does NOT confirm or unclear**:
❌ DO NOT TAG relationship
❌ Leave field empty or "Unknown"
```

#### **Edge Case 3: Name Change After Marriage**

```
DATABASE:
├─ MaryLim_5678 (Last contact: 2023-11-20, Status: Won)

NEW CLIENT: "Mary Tan (9123 5678), refinancing HDB"

VERIFICATION:
⚠️ POTENTIAL NAME CHANGE:
- Same English name: "Mary"
- Different surname: "Lim" → "Tan"
- SAME phone last 4: "5678"
- Time gap: 2 years (marriage window)

❓ ASK CLIENT:
"I have a record for Mary Lim with phone ending 5678. Is this you?"
   - "Yes, I got married and changed surname" → UPDATE MaryLim_5678
     → RENAME folder to MaryTan_5678 (keep history)
   - "No, different person" → CREATE MaryTan_5678

DECISION:
⚠️ WAIT for confirmation before proceeding
```

#### **Edge Case 4: Same Phone Last 4, Different Names**

```
DATABASE:
├─ JohnLim_9876 (John Lim Wei Ming, +65 9123 9876)

NEW CLIENT: "Sarah Tan (8888 9876)"

VERIFICATION:
✅ CONFIRMED DIFFERENT CLIENTS:
- Different full names
- Different phone numbers (only last 4 same)
- No other overlapping identifiers

COLLISION DETECTED:
- Folder naming collision: [Name]_9876 already exists

SOLUTION:
✅ USE MIDDLE DIGITS for uniqueness:
- JohnLim_9876 (existing)
- SarahTan_8876 (use last 4 from 8888 8876)
  OR
- SarahTan_9876b (append suffix)

DECISION:
✅ CREATE SarahTan_8876 (using different unique digits)
```

#### **Edge Case 5: Multiple Properties (Same Client)**

```
DATABASE:
├─ BrentHo_9876 (Property: Blk 123 AMK #05-123, HDB)

NEW CLIENT: "Brent Ho (9876), buying private condo at Orchard"

VERIFICATION:
✅ SAME CLIENT (name + phone match)
⚠️ DIFFERENT PROPERTY (HDB → Condo)

DECISION:
✅ UPDATE existing folder: BrentHo_9876
✅ ADD new property to profile:
   profile.json:
   {
     "properties": [
       {
         "address": "Blk 123 AMK #05-123",
         "type": "HDB",
         "status": "Owned (refinanced 2025-03)"
       },
       {
         "address": "Orchard Condo",
         "type": "Private",
         "status": "Purchasing (2025-10)"
       }
     ]
   }
```

#### **Edge Case 6: Returning Client After Loss**

```
DATABASE:
├─ DavidWong_5555
    ├─ outcome.json: "LOST" (2025-05-10, reason: "Went with competitor")
    └─ psychology.json: "Price-Driven"

NEW CLIENT: "David Wong (5555), need mortgage quote"

VERIFICATION:
✅ SAME CLIENT (exact match)
⚠️ PREVIOUS OUTCOME: LOST

DECISION:
✅ UPDATE existing folder (returning client)
✅ ADD note: "Client returned after 5 months (competitor didn't deliver?)"
✅ RESET outcome: "LOST" → "PENDING" (new opportunity)
✅ REVIEW previous psychology:
   - Was Price-Driven before
   - Check if still same type
   - Learn from previous loss (what didn't work?)
```

---

### Step 5: Generate Unique Client ID

**If new client confirmed, generate unique ID**:

```javascript
ALGORITHM:
1. Base: [FirstNameLastName]_[PhoneLast4]
2. If collision:
   - Check if same client → UPDATE
   - If different client → Use alternative:
     a. Different phone digits: [Name]_[PhoneLast5th6th7th8th]
     b. Add suffix: [Name]_[Last4]b
     c. Add birth year: [Name]_[Last4]_[Year]

EXAMPLES:
├─ BrentHo_9876 (standard)
├─ BrentHo_2398 (collision, used 5th-8th digits of 9123 2398 76)
├─ BrentHo_9876b (collision, added suffix)
└─ BrentHo_9876_1985 (collision, added birth year)
```

**Canonical Key Generation** (for database indexing):

```javascript
CANONICAL_KEY = {
  "primary": SHA256(FullName + PhoneFull),
  "name_variant_1": SHA256(EnglishName + Surname + PhoneLast4),
  "name_variant_2": SHA256(ChineseName + PhoneLast4),
  "phone_key": SHA256(PhoneFull),
  "property_key": SHA256(PropertyAddress)
}

USAGE:
- Search by any variant
- Detect duplicates
- Handle name changes (phone key remains same)
```

---

## Verification Checklist (Before Folder Creation/Update)

```
BEFORE creating/updating folder, confirm:

✅ Searched database for:
   □ Exact name match
   □ Fuzzy name match (Levenshtein <3)
   □ Phone number match (full + last 4)
   □ Property address match
   □ Family name + property match

✅ Reviewed all potential matches:
   □ Evaluated confidence score (0-100%)
   □ Checked for conflicting data
   □ Identified edge cases (family, name change, etc.)

✅ Determined action:
   □ UPDATE existing folder (returning client)
   □ CREATE new folder (new client, unique ID generated)
   □ ASK for more info (ambiguous, need clarification)

✅ If UPDATE:
   □ Confirmed 100% match (name + phone + context)
   □ Loaded existing profile
   □ Ready to add new conversation

✅ If CREATE:
   □ Confirmed NO existing match
   □ Generated unique folder name (no collision)
   □ Generated canonical keys for indexing
   □ Ready to initialize new profile

✅ If ASK:
   □ Identified specific ambiguity
   □ Prepared clarifying question
   □ Listed possible outcomes based on answer
```

---

## Output Format (After Verification)

```markdown
# CLIENT IDENTITY VERIFICATION COMPLETE

## Decision: [UPDATE / CREATE / ASK]

### If UPDATE:
**Client Identified**: BrentHoMingXiu_9876
**Confidence**: 99%
**Action**: Load existing profile and add new conversation
**Profile Path**: /clients/BrentHoMingXiu_9876/
**Last Contact**: 2025-03-10
**Previous Outcome**: Won (DBS 1.55%)
**Context Change**: Refinancing again (different property?)

### If CREATE:
**New Client**: BrentHo_9876
**Unique ID Generated**: BrentHo_9876
**Canonical Keys**: [Generated SHA256 hashes]
**Action**: Initialize new profile
**Profile Path**: /clients/BrentHo_9876/ (will be created)

### If ASK:
**Ambiguity Detected**: [Description]
**Clarifying Question**: "Are you the same Brent Ho who refinanced in March 2025?"
**Possible Outcomes**:
- "Yes" → UPDATE BrentHoMingXiu_9876
- "No" → CREATE BrentHo_XXXX (provide new identifier)

---

## Next Steps:

1. [ACTION_REQUIRED]: User confirmation before proceeding
2. If confirmed → /analyze-client-psychology [UPDATE/CREATE mode]
3. If ambiguous → Ask clarifying question, then retry verification
```

---

## Integration with /analyze-client-psychology

**Modified Flow**:

```
OLD FLOW:
User → /analyze-client-psychology → AI creates folder → Analyze

NEW FLOW (SAFE):
User → /verify-client-identity → Review matches → Confirm decision
     → /analyze-client-psychology (with verified ID) → Safe create/update
```

**Safety Lock**:
```javascript
if (!clientIdVerified) {
  throw Error("VERIFICATION REQUIRED: Run /verify-client-identity first");
}
```

---

## Usage Examples

### Example 1: Clear Existing Client
```bash
Input: "Hi, Brent Ho here (9876). Need mortgage quote."

/verify-client-identity

Output:
✅ EXACT MATCH: BrentHoMingXiu_9876 (100% confidence)
RECOMMENDATION: UPDATE existing folder

User confirms: "Yes, update"
→ Proceed to /analyze-client-psychology (update mode)
```

### Example 2: New Client
```bash
Input: "Hi, I'm Sarah Tan (1234). Looking to buy HDB."

/verify-client-identity

Output:
✅ NO MATCHES FOUND
RECOMMENDATION: CREATE new folder (SarahTan_1234)

User confirms: "Yes, new client"
→ Proceed to /analyze-client-psychology (create mode)
```

### Example 3: Ambiguous (Needs Clarification)
```bash
Input: "John Tan (9876)"

/verify-client-identity

Output:
⚠️ MULTIPLE MATCHES:
- JohnTanWeiMing_9876
- JohnTanKaiWei_5432

CLARIFICATION NEEDED: "What's your full Chinese name?"

User provides: "John Tan Wei Ming"
→ Re-verify → UPDATE JohnTanWeiMing_9876
```

---

## Error Prevention Metrics

**Before Verification System**:
- Duplicate folder creation: ~15% error rate
- Family member confusion: ~10% error rate
- Name change not detected: ~5% error rate

**After Verification System**:
- Target: 0% folder creation errors
- Method: 100% human confirmation before commit
- Safeguard: Cannot bypass verification step

---

## Technical Implementation

**Database Schema for Verification**:

```json
{
  "clients_index": {
    "BrentHoMingXiu_9876": {
      "canonical_keys": {
        "primary": "sha256_hash_1",
        "name_variant_english": "sha256_hash_2",
        "name_variant_chinese": "sha256_hash_3",
        "phone": "sha256_hash_4",
        "property": "sha256_hash_5"
      },
      "identifiers": {
        "full_name": "Brent Ho Ming Xiu",
        "english_name": "Brent",
        "chinese_surname": "Ho",
        "chinese_given_name": "Ming Xiu",
        "phone_full": "+65 9123 9876",
        "phone_last_4": "9876",
        "property_current": "Blk 123 Ang Mo Kio #05-123",
        "properties_all": ["Blk 123 AMK #05-123"]
      },
      "metadata": {
        "created": "2025-03-10",
        "last_updated": "2025-10-09",
        "status": "existing",
        "outcome": "won",
        "family_links": []
      }
    }
  }
}
```

**Search Algorithm** (Pseudo-code):

```python
def verify_client_identity(input_data):
    # Step 1: Extract identifiers
    identifiers = extract_identifiers(input_data)

    # Step 2: Multi-strategy search
    exact_matches = search_exact(identifiers.name, identifiers.phone)
    fuzzy_matches = search_fuzzy(identifiers.name)
    phone_matches = search_phone(identifiers.phone_last_4)
    property_matches = search_property(identifiers.property)
    family_matches = search_family(identifiers.surname, identifiers.property)

    # Step 3: Evaluate matches
    all_matches = combine_and_rank(
        exact_matches,
        fuzzy_matches,
        phone_matches,
        property_matches,
        family_matches
    )

    # Step 4: Determine confidence
    if len(exact_matches) == 1:
        return {"decision": "UPDATE", "confidence": 99, "folder": exact_matches[0]}
    elif len(exact_matches) == 0 and len(fuzzy_matches) == 0:
        return {"decision": "CREATE", "confidence": 99, "folder": generate_unique_id(identifiers)}
    else:
        return {"decision": "ASK", "confidence": 50, "matches": all_matches}

    # Step 5: Require human confirmation
    return wait_for_user_confirmation()
```

---

## Best Practices

1. **Always Run Verification First**: Never skip this step
2. **Review All Matches**: Even if exact match found, check for conflicts
3. **Ask When Uncertain**: Better to ask than create duplicate
4. **Document Edge Cases**: Add to knowledge base for future
5. **Use Canonical Keys**: For robust database indexing
6. **Link Family Members**: Track relationships for context
7. **Handle Name Changes**: Keep history when surname changes
8. **Audit Trail**: Log all verification decisions

---

## Success Criteria

✅ **Zero folder duplication errors**
✅ **100% identity verification before folder creation**
✅ **Family member relationships properly tracked**
✅ **Name changes handled correctly**
✅ **Phone collision edge cases resolved**
✅ **Returning clients correctly identified**
✅ **Clear audit trail of all decisions**
