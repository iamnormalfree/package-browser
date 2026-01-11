Generate competitive analysis to counter client's current bank (for refinancing cases).

## ⚠️ DATA VERIFICATION CHECKPOINT (Run FIRST)

**CRITICAL**: Before analyzing switching economics, verify you have ACTUAL client data with evidence.

### Question: Do I have real client data with current bank information?

**If YES** (client folder exists):
1. Read `clients/[ClientFolder]/profile.json`
2. Extract ACTUAL values with source citations:
   - `currentBank: "OCBC" [Source: profile.json:29]`
   - `currentRate: 3.0 [Source: profile.json:30]`
   - `loanAmount: $1,154,857.89 [Source: profile.json:7]`
   - `lockInRemaining: X months [Source: profile.json:XX]`
3. Verify all required fields present
4. Proceed with switching analysis

**If NO** (new client or missing current bank data):
1. **ASK USER** for required data:
   - "What is the client's current bank?"
   - "What is their current interest rate?"
   - "How many months of lock-in remaining?"
   - "What is the outstanding loan amount?"
2. **NEVER** fabricate current bank details
3. **NEVER** assume current rate or bank
4. **NEVER** use placeholder data for real switching analysis
5. Wait for user to provide actual data

**NEVER**:
- ❌ Assume current bank based on patterns
- ❌ Estimate current rate (even "probably around X%")
- ❌ Fabricate lock-in period
- ❌ Use generic examples for real client analysis
- ❌ Proceed without verified current bank data

**Evidence Rule**: Current bank data must have source citation before switching analysis.

**Response-Awareness Framework Integration**:
- **#DATA_FABRICATION**: Prevented via mandatory verification
- **#QUESTION_SUPPRESSION**: ASK USER when current bank data missing
- **#COMPLETION_DRIVE**: Blocked by evidence requirement
- **#CARGO_CULT**: Only analyze what user requested (switching economics)

---

## Purpose & Context

**CRITICAL**: This command is for REFINANCING clients who have DECIDED to switch banks.

**What This Command Does**:
- Analyzes switching economics (costs vs savings)
- Recommends WHEN to switch (now vs wait for lock-in to end)
- Quantifies net savings from switching to competitor banks

**What This Command Does NOT Do**:
- ❌ Does NOT suggest repricing/renegotiation with current bank
- ❌ Does NOT recommend staying with current bank
- ❌ Client has already decided to refinance = switch to another bank

**Use Cases**:
1. **Switching Economics**: Calculate costs and savings of switching to OTHER banks
2. **Timing Strategy**: When to switch (wait for lock-in to end vs pay penalty now)
3. **Break-Even Analysis**: How long to recoup switching costs

**Important Context**:
- Refinancing = Switching to a DIFFERENT bank
- Repricing = Renegotiating with SAME bank (handled via separate `/counter-repricing` workflow)
- This command is ONLY for refinancing (switching) scenarios

**Note**: `/analyze-client` already EXCLUDES current bank from recommendations (refinancing = switching).
This command provides the detailed economics and timing strategy for the switch.

---

## Your Task

Analyze why client should switch from current bank and quantify the savings.

## Input Required

```json
{
  "loanAmount": 800000,
  "propertyType": "HDB",
  "currentBank": "UOB",
  "currentRate": 2.1,
  "currentLockInRemaining": 6,  // months
  "remainingLoanTenure": 25     // years
}
```

## Process

### 1. **Get Current Bank's Best Offer** (For Comparison Only)
   - Check `bank-comparisons-manual.md/[currentBank].md`
   - Find their best current package for this client
   - **Note**: This is for COMPARISON purposes only (not to suggest renegotiation)
   - If better than client's current rate → shows they're on legacy package (strengthens switch case)
   - If worse → reinforces case to switch to competitor banks
   - **Remember**: Client has decided to refinance = switch to OTHER banks

### 2. **Get Top 3 Competitor Offers**
   - Query all other banks
   - Filter by property type + loan amount
   - Rank by net cost

### 3. **Calculate Switching Economics**

   **If Lock-In Remaining**:
   ```
   Penalty = Usually 1.5% of outstanding loan (check bank's terms)
   Example: 1.5% × $800,000 = $12,000

   Legal Fees = $2,500 - $3,500 (refinancing)
   Valuation Fee = $300 - $500

   Total Switching Cost = Penalty + Legal + Valuation
   Example: $12,000 + $3,000 + $500 = $15,500
   ```

   **Annual Savings**:
   ```
   Current Annual Cost = Loan × CurrentRate
   Example: $800,000 × 2.1% = $16,800/year

   New Annual Cost = Loan × NewRate
   Example: $800,000 × 1.55% = $12,400/year

   Annual Savings = $16,800 - $12,400 = $4,400/year
   ```

   **Break-Even Period**:
   ```
   Break-Even = Switching Cost ÷ Annual Savings
   Example: $15,500 ÷ $4,400 = 3.5 years
   ```

   **Net Savings (5-year projection)**:
   ```
   5-Year Savings = (Annual Savings × 5) - Switching Cost
   Example: ($4,400 × 5) - $15,500 = $22,000 - $15,500 = $6,500
   ```

### 4. **Decision Framework (Refinancing ONLY)**

   **⚠️ CRITICAL**: This framework is ONLY for clients who have decided to refinance (switch banks).

   **DO NOT suggest repricing/renegotiation** - client has already decided to switch.

   **SWITCH NOW** if:
   - No lock-in remaining (no penalty)
   - Break-even < 2 years
   - Net savings (5Y) > $5,000
   - Current rate significantly above market (>0.5% difference)
   - Lock-in penalty < 6 months worth of savings

   **WAIT UNTIL LOCK-IN ENDS** if:
   - Lock-in remaining < 6 months
   - Penalty > annual savings (not worth paying penalty)
   - Lock-in ends soon enough to avoid rate increases
   - Can still capture most savings by waiting

   **SWITCH NOW (Despite Penalty)** if:
   - Lock-in remaining > 6 months BUT
   - Savings are large enough to justify penalty
   - Break-even (including penalty) < 2 years
   - Risk of rates increasing while waiting

### 5. **Generate Competitive Analysis**

   **Format: WhatsApp Message**
   ```
   🔄 REFINANCING ANALYSIS - [CLIENT_NAME]

   📊 YOUR CURRENT SITUATION:
   Bank: [CURRENT_BANK]
   Rate: [CURRENT_RATE]%
   Outstanding: $[LOAN_AMOUNT]
   Lock-in: [MONTHS] months remaining

   💰 CURRENT COST (Next 2 Years):
   Interest: $[CURRENT_2Y_COST]

   ━━━━━━━━━━━━━━━━━━━━━━━━━━

   🏆 BEST ALTERNATIVE: [NEW_BANK_OBFUSCATED]
   Rate: [NEW_RATE]%
   Lock-in: [PERIOD] years
   Features: [FEATURES]

   Interest (2Y): $[NEW_2Y_COST]
   Cash Rebate: -$[REBATE]
   NET COST: $[NET]

   ━━━━━━━━━━━━━━━━━━━━━━━━━

   💵 SWITCHING ECONOMICS:

   Switching Costs:
   • Lock-in penalty: $[PENALTY]
   • Legal fees: $[LEGAL]
   • Valuation: $[VALUATION]
   • Total: $[TOTAL_COST]

   Savings:
   • Annual savings: $[ANNUAL_SAVINGS]
   • 2-year savings: $[2Y_SAVINGS]
   • 5-year savings: $[5Y_SAVINGS]
   • NET (after costs): $[NET_SAVINGS]

   Break-even: [MONTHS] months

   ━━━━━━━━━━━━━━━━━━━━━━━━━

   🎯 RECOMMENDATION:

   [If strong case to switch now:]
   ✅ SWITCH NOW
   • Save $[NET_SAVINGS] over 5 years
   • Break-even in [MONTHS] months (including penalty)
   • Better rate + features (FC12, partial payment)
   • Start application now for [NEW_BANK]

   [If penalty too high:]
   ⏳ WAIT [X] MONTHS (Until lock-in ends)
   • Lock-in ends: [DATE]
   • Penalty cost: $[PENALTY] (not worth it now)
   • Waiting saves penalty, still capture $[SAVINGS]
   • Start application 2 months before lock-in ends

   [If large savings despite penalty:]
   ✅ SWITCH NOW (Worth paying penalty)
   • Net savings: $[NET_SAVINGS] (after penalty)
   • Break-even: [MONTHS] months (justifies penalty cost)
   • Rates may increase if you wait - lock in now

   ━━━━━━━━━━━━━━━━━━━━━━━━━

   📋 NEXT STEPS:

   [If switching NOW:]
   1. Confirm package selection: [RECOMMENDED_BANK]
   2. Submit application this week
   3. Coordinate timing with current bank (minimize double-payment)
   4. Arrange for legal documentation

   [If WAITING for lock-in to end:]
   1. Set reminder for [DATE - 2 months before lock-in ends]
   2. Start application 2 months before lock-in expires
   3. Monitor rates in the meantime
   4. Time approval for lock-in end date

   Questions? Call [YOUR_CONTACT]
   ⏰ Package valid until: [DATE+5days]
   ```

### 6. **Visual Comparison Table**

   ```
   ┌────────────────────────────────────────────┐
   │     CURRENT vs RECOMMENDED (5 Years)       │
   ├────────────────┬──────────┬────────────────┤
   │                │ Current  │  Recommended   │
   │                │  [BANK]  │    [BANK]      │
   ├────────────────┼──────────┼────────────────┤
   │ Rate           │ [X]%     │ [Y]%           │
   │ Lock-in        │ [A] yrs  │ [B] yrs        │
   │ Flexibility    │ [FC]     │ [FC12]         │
   │ Partial Pmt    │ No       │ 10% allowed    │
   ├────────────────┼──────────┼────────────────┤
   │ 5Y Interest    │ $[XXX]   │ $[YYY]         │
   │ Cash Rebate    │ $0       │ -$[RRR]        │
   │ Switch Costs   │ $0       │ -$[CCC]        │
   ├────────────────┼──────────┼────────────────┤
   │ NET COST (5Y)  │ $[XXX]   │ $[ZZZ]         │
   │ SAVINGS        │    -     │ $[SAVINGS]     │
   └────────────────┴──────────┴────────────────┘
   ```

### 7. **Edge Cases (Refinancing Context)**

   **Client's Current Package No Longer Offered**:
   - "Your [CURRENT_BANK] 2.1% package is no longer available (legacy package)"
   - "Market rates now 1.55-1.75% - you're paying 0.35-0.55% above market"
   - **Action**: Strong case to switch NOW (legacy package = no internal repricing option)

   **Lock-In Just Ended**:
   - "No penalty - switch immediately to capture savings"
   - "Every month you delay costs $[MONTHLY_OVERPAYMENT]"
   - **Action**: URGENT - Start application this week

   **Lock-In Ends Soon (< 3 months)**:
   - "Wait [X] days to avoid $[PENALTY] penalty"
   - "Start application NOW, time approval for after lock-in ends"
   - "Lock in rate now (pre-approval) to avoid rate increases"
   - **Action**: Strategic timing - apply now, complete after lock-in expires

   **Lock-In Ends in 6+ Months**:
   - "Lock-in penalty: $[PENALTY]"
   - "Annual savings: $[SAVINGS]"
   - "Penalty = [X] months of savings"
   - **Decision**: If penalty < 12 months of savings → SWITCH NOW
   - **Decision**: If penalty > 12 months of savings → WAIT for lock-in to end

   **Rates Trending Upward**:
   - "Market rates increasing (was 1.50%, now 1.70%)"
   - "Waiting may cost more than penalty"
   - **Action**: Consider switching NOW even with penalty to lock current rates

### 8. **Output**
   - WhatsApp message with switching analysis (to OTHER banks)
   - Recommendation: **Switch Now** OR **Wait Until Lock-In Ends**
   - Net savings calculation (after switching costs)
   - Break-even timeline (including penalty if applicable)
   - Next steps (application timeline)

   **⚠️ CRITICAL**: Output should ONLY recommend switching timing, NEVER suggest repricing/renegotiation

## Example

⚠️ **GENERIC EXAMPLE - NOT REAL CLIENT DATA**

**Input** (placeholder values):
```json
{
  "loanAmount": 800000,                    // [EXAMPLE VALUE]
  "currentBank": "[EXAMPLE: UOB]",         // [NOT REAL DATA]
  "currentRate": 2.1,                      // [EXAMPLE VALUE]
  "currentLockInRemaining": 6              // [EXAMPLE VALUE - months]
}
```

**Output** (based on example values):
- Current 2Y cost: $33,600
- DBS 1.55% 2Y cost: $21,800 (after $3k rebate)
- Switching costs: $15,500
- Annual savings: $4,400
- Break-even: 3.5 years
- Net 5Y savings: $6,500
- **Recommendation**: SWITCH NOW (positive net savings)

---

**For ACTUAL client switching analysis**: Load current bank data from `clients/[ClientFolder]/profile.json` with evidence citations

## Pro Tips (Refinancing Context)

**Timing Strategy**:
- If lock-in < 3 months: Wait to avoid penalty, start application now
- If lock-in > 12 months BUT savings justify penalty: Switch now
- If rates trending up: Switch now to lock current rates

**Economic Thresholds**:
- If net savings < $2k over 5 years: Probably not worth switching hassle
- If break-even (including penalty) > 3 years: Consider waiting
- If annual savings > penalty cost: Strong case to switch now

**Application Timing**:
- Approval takes 6-8 weeks typically
- Start 2 months before lock-in ends (strategic timing)
- Coordinate completion with lock-in expiry date

**Switching Costs**:
- Penalty: Usually 1.5% of outstanding loan
- Legal fees: $2,500-$3,500 (some banks subsidize)
- Valuation: $300-$500
- Total: Budget $15,000-$20,000 for $1M loan

**⚠️ CRITICAL**: This command is ONLY for refinancing (switching banks). Do NOT suggest repricing/renegotiation.
