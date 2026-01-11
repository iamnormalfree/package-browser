Extract client profile from WhatsApp screenshot and generate mortgage analysis.

## ⚠️ DATA EXTRACTION SAFEGUARDS

**CRITICAL**: Only extract data that is VISIBLE in the screenshot. Never fabricate or infer data.

**Rules**:
- ✅ Extract ONLY what you can SEE in the screenshot
- ❌ NEVER fabricate details not present
- ❌ NEVER infer data from context
- ❌ NEVER assume missing fields
- ⚠️ If ambiguous, ASK USER for clarification

**Response-Awareness Framework**:
- **#DATA_FABRICATION**: Extract only visible data, never fabricate
- **#COMPLETION_DRIVE**: Mark uncertain extractions, don't fill gaps
- **#QUESTION_SUPPRESSION**: Ask when text is ambiguous

---

## Your Task

1. **Analyze Screenshot**
   - Read the WhatsApp conversation screenshot
   - Extract client information using pattern recognition
   - **ONLY extract data visibly present in screenshot**

2. **Extract Client Profile Fields**

   **LOAN AMOUNT** (required):
   - "$800k", "800k loan" → 800000
   - "$1.2M", "1.2 million" → 1200000
   - "need to borrow 500k" → 500000

   **PROPERTY TYPE** (required):
   - "HDB", "flat", "BTO" → "HDB"
   - "condo", "private", "apartment" → "Private"

   **PURCHASE TYPE** (required):
   - "refinance", "refi", "current loan", "switch banks" → "Refinancing"
   - "buying", "purchase", "new property", "OTP" → "New"

   **CURRENT BANK** (for refinancing):
   - "with DBS now", "current bank is UOB" → extract bank name
   - "currently at HSBC" → "HSBC"

   **CURRENT RATE** (for refinancing):
   - "paying 2.1%", "at 1.85%" → extract number
   - "2 year fixed 1.75%" → 1.75

   **LOCK-IN REMAINING** (for refinancing):
   - "6 months left", "still locked for 1 year" → extract months
   - "lock-in ends Dec 2025" → calculate months from today

   **PROPERTY VALUE** (optional):
   - "valued at $1.2M", "property worth 1.5 million" → extract number

   **URGENCY**:
   - "urgent", "ASAP", "this week", "need by Friday" → "Immediate"
   - "by end of month", "within 2 weeks" → "Within 2 weeks"
   - "no rush", "just looking", "exploring options" → "Flexible"

   **FLEXIBILITY PREFERENCE**:
   - "want flexibility", "need to exit early", "FC12" → "High"
   - "locked in is fine", "don't mind commitment" → "Low"

   **EMPLOYMENT**:
   - "self-employed", "own business" → "Self-Employed"
   - "salaried", "working at [company]" → "Salaried"

   **INCOME/ASSETS** (for tier eligibility):
   - "earn $8k/month", "salary 12k" → extract monthlyIncome
   - "have $350k in savings", "assets of 500k" → extract liquidAssets

3. **Show Extracted Profile** for confirmation (WITH SOURCE CITATIONS)
   ```
   📋 EXTRACTED PROFILE (with evidence):

   ✅ Loan Amount: $800,000 [Source: Line 2 of screenshot]
   ✅ Property Type: HDB [Source: Line 1 of screenshot]
   ✅ Purchase Type: Refinancing [Source: Line 1 "refinancing my HDB"]

   Current Situation:
   • Bank: [BANK] [Source: Line 2 of screenshot]
   • Rate: 2.1% [Source: Line 2 of screenshot]
   • Lock-in Remaining: 6 months [Source: Line 3 of screenshot]

   Additional Info:
   • Property Value: $1.2M (LTV: 67%) [Source: Line 2 of screenshot]
   • Urgency: Within 2 weeks [Inferred from "end of month" - Line 3]

   ❓ Missing Info (NOT visible in screenshot):
   • Client name (for personalization)
   • Contact number (for follow-up)

   **Evidence Trail**: All values cited from screenshot locations above

   Is this correct? Reply "Yes" to proceed or provide corrections.
   ```

4. **If Confirmed: Run Analysis**
   - Use extracted profile to run `/analyze-client` command
   - Generate WhatsApp message with recommendations
   - Highlight comparison vs current bank (if refinancing)

5. **If Information Missing**
   - Ask specific questions:
     * "What's the loan amount?"
     * "HDB or private property?"
     * "New purchase or refinancing?"

6. **Handle Ambiguity**
   - If multiple interpretations possible, ask for clarification
   - Example: "1.5" could be $1.5M loan or 1.5% rate → Ask: "Did you mean $1.5M loan amount or 1.5% interest rate?"

7. **Common Screenshot Patterns**

   ⚠️ **GENERIC EXAMPLE - NOT REAL CLIENT MESSAGE**

   **Example Client Message**:
   ```
   [EXAMPLE CONVERSATION - NOT REAL]

   "Hi, I'm refinancing my HDB. Currently with [BANK] at 2.1%.
   Outstanding loan is $800k. Property valued at $1.2M.
   Lock-in ends in 6 months. Need to decide by end of month."
   ```

   **Example Extracted Data**:
   ```json
   {
     "purchaseType": "Refinancing",      // [Extracted from "refinancing"]
     "propertyType": "HDB",               // [Extracted from "HDB"]
     "loanAmount": 800000,                // [Extracted from "$800k"]
     "currentBank": "[BANK]",             // [Extracted from visible text]
     "currentRate": 2.1,                  // [Extracted from "2.1%"]
     "currentLockInRemaining": 6,         // [Extracted from "6 months"]
     "propertyValue": 1200000,            // [Extracted from "$1.2M"]
     "urgency": "Within 2 weeks"          // [Inferred from "end of month"]
   }
   ```

   **Note**: For REAL screenshots, cite location: `[Line 3 of screenshot]`

8. **Edge Cases**

   **Multiple Properties**:
   "I have 2 properties..." → Ask: "Which property are you refinancing?"

   **Unclear Loan Amount**:
   "Need a loan for my $1M property" → Ask: "What's the loan amount? (Property value is $1M, but loan amount depends on down payment)"

   **Missing Property Type**:
   No mention of HDB/Private → Ask: "Is this an HDB or private property?"

9. **Output Format**
   - Show extracted profile
   - Wait for confirmation
   - Generate full analysis with recommendations
   - Provide WhatsApp message template

## Example Usage

**User**: [Attaches WhatsApp screenshot showing conversation about refinancing]

**You**:
1. Read screenshot
2. Extract: $800k HDB refinancing, current UOB 2.1%
3. Show extracted profile
4. Ask for confirmation
5. Generate analysis with top 3 packages
6. Show savings vs current UOB rate

## Pro Tips

- Look for currency symbols ($, SGD) near numbers
- "k" = thousand, "M" = million
- Bank abbreviations: DBS, UOB, OCBC, HSBC, SCB, MB (Maybank)
- Common typos: "refi" = refinancing, "LO" = letter offer
- If screenshot has multiple messages, extract from all messages in sequence
