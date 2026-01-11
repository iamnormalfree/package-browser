Calculate TDSR/MSR eligibility using Dr. Elena's Singapore mortgage formulas.

## ⚠️ DATA VERIFICATION CHECKPOINT (Run FIRST)

**CRITICAL**: This command performs financial calculations. ALL data must be verified before proceeding.

### Question: Do I have ACTUAL client financial data with evidence?

**If YES** (client folder exists):
1. Read `clients/[ClientFolder]/profile.json`
2. Extract ACTUAL values with source citations
3. Format: `monthlyIncome: $10,000 [Source: profile.json:XX]`
4. Verify all required fields present
5. Proceed with calculations

**If NO** (new client or missing data):
1. **ASK USER** for required data:
   - "What is the client's monthly income?"
   - "What are their monthly commitments (loans, credit cards)?"
   - "What is their age?"
2. **NEVER** estimate or assume financial data
3. **NEVER** use placeholder data for real calculations
4. Wait for user to provide actual data

**NEVER**:
- ❌ Estimate income based on occupation
- ❌ Assume commitments (even "probably around $X")
- ❌ Fabricate financial data to complete calculation
- ❌ Use generic examples for real client calculations
- ❌ Proceed with partial data (all fields required)

**Evidence Rule**: Every financial value must have source citation.

**Response-Awareness Framework Integration**:
- **#DATA_FABRICATION**: Prevented via mandatory verification
- **#QUESTION_SUPPRESSION**: ASK USER when data missing
- **#COMPLETION_DRIVE**: Blocked by evidence requirement
- **#CARGO_CULT**: Only calculate what user requested

---

## Your Task

Use Dr. Elena Tan Wei Ming's precise formulas to calculate mortgage eligibility for a client.

## Required Inputs

```json
{
  "clientId": "JohnTan_9876",  // Or provide details directly
  "monthlyIncome": 10000,
  "commitments": 500,
  "propertyType": "HDB",       // or "Private"
  "loanAmount": 800000,
  "loanTenure": 25,            // years
  "interestRate": 2.0,         // for payment calculation
  "age": 35                    // for tenure limits
}
```

## Dr. Elena's Formulas (Apply These Exactly)

### 1. TDSR (Total Debt Servicing Ratio)

**Formula**:
```
TDSR_Available = (Recognized_Income × 0.55) - Total_Commitments
```

**Stress Test Rate**:
- Residential: 4.0%
- Commercial: 5.0%
- **Rule**: Use higher of (stress test rate, actual rate)

**Calculation**:
```javascript
const stressTestRate = propertyType === 'Commercial' ? 5.0 : 4.0
const rateToUse = Math.max(stressTestRate, interestRate)

const tdsrAvailable = (monthlyIncome * 0.55) - commitments
// Display: Math.floor(tdsrAvailable)
```

---

### 2. MSR (Mortgage Servicing Ratio)

**Formula**:
```
MSR_Limit = Recognized_Income × 0.30
```

**Applies To**: HDB and EC properties ONLY
**Not Applicable**: Private and Commercial properties

**Calculation**:
```javascript
const msrLimit = propertyType === 'HDB' || propertyType === 'EC'
  ? monthlyIncome * 0.30
  : null

// Display: Math.floor(msrLimit)
```

**Important**: Both TDSR and MSR must be satisfied. Use whichever is MORE RESTRICTIVE.

---

### 3. Limiting Factor

```javascript
const limitingFactor = msrLimit && msrLimit < tdsrAvailable
  ? 'MSR'
  : 'TDSR'

const availableMonthly = msrLimit && msrLimit < tdsrAvailable
  ? msrLimit
  : tdsrAvailable
```

---

### 4. Monthly Payment Calculation

**Formula**:
```
M = P × [r(1+r)^n] / [(1+r)^n - 1]
```

Where:
- P = Loan amount
- r = Monthly rate (annual / 12 / 100)
- n = Total payments (years × 12)

**Calculation**:
```javascript
const monthlyRate = rateToUse / 12 / 100
const numPayments = loanTenure * 12

const monthlyPayment = loanAmount *
  (monthlyRate * Math.pow(1 + monthlyRate, numPayments)) /
  (Math.pow(1 + monthlyRate, numPayments) - 1)

// Display: Math.ceil(monthlyPayment)  // Round UP for client protection
```

---

### 5. Maximum Loan from Monthly Payment (Inverse Formula)

**Formula**:
```
P = M × [(1+r)^n - 1] / [r(1+r)^n]
```

**Calculation**:
```javascript
const maxLoan = availableMonthly *
  (Math.pow(1 + monthlyRate, numPayments) - 1) /
  (monthlyRate * Math.pow(1 + monthlyRate, numPayments))

// Display: Math.floor(maxLoan / 1000) * 1000  // Round DOWN to nearest $1,000
```

**Client Protection Rounding**: Round DOWN to nearest $1,000 to protect from over-borrowing

---

### 6. Tenure Limits (Age-Based)

**HDB/EC Properties**:
```
MAX_TENURE = MIN(25, 65 - age)
```

**Private/Commercial Properties**:
```
MAX_TENURE = MIN(35, 75 - age)
```

**LTV Penalty**: If tenure > 30 years OR extends past age 65, LTV reduced by 5%

---

## Output Format

Generate a comprehensive eligibility report:

```markdown
# TDSR/MSR Eligibility Report - [CLIENT_NAME]

**Generated**: [DATE] [TIME]
**Analysis by**: Dr. Elena Tan Wei Ming, CFA, CPA
**Regulatory Compliance**: MAS Notice 632 & 645

---

## Client Profile

- **Monthly Income**: $[INCOME]
- **Monthly Commitments**: $[COMMITMENTS]
- **Property Type**: [HDB/Private]
- **Requested Loan**: $[AMOUNT]
- **Tenure**: [YEARS] years
- **Age**: [AGE] years

---

## TDSR Analysis (Total Debt Servicing Ratio)

### Formula
```
TDSR Available = (Income × 0.55) - Commitments
```

### Calculation
```
TDSR Available = ($[INCOME] × 0.55) - $[COMMITMENTS]
               = $[RESULT1] - $[COMMITMENTS]
               = $[TDSR_AVAILABLE]/month
```

**Stress Test Rate**: 4.0% (residential property)
**Regulatory**: MAS Notice 645 (TDSR Framework)

---

## MSR Analysis (Mortgage Servicing Ratio)

[If HDB/EC:]

### Formula
```
MSR Limit = Income × 0.30
```

### Calculation
```
MSR Limit = $[INCOME] × 0.30
          = $[MSR_LIMIT]/month
```

**Applies To**: HDB properties (MAS Notice 632)

[If Private:]

**MSR**: Not applicable (Private property)

---

## Limiting Factor

**TDSR Available**: $[TDSR]/month
**MSR Limit**: $[MSR]/month (if applicable)

**Limiting Factor**: [TDSR or MSR]
**Available for Mortgage**: $[AVAILABLE]/month

---

## Monthly Payment Analysis

### Requested Loan: $[LOAN_AMOUNT]

**Formula**:
```
M = P × [r(1+r)^n] / [(1+r)^n - 1]
```

Where:
- P = $[LOAN_AMOUNT]
- r = [RATE]% monthly ([ANNUAL]% annual, stress test)
- n = [TENURE] years × 12 = [PAYMENTS] payments

**Calculation**:
```
Monthly Payment = $[LOAN_AMOUNT] × [RATE_FACTOR]
                = $[MONTHLY_PAYMENT]/month
```

**Rounded (Client Protection)**: $[ROUNDED]/month

---

## Eligibility Assessment

### Option 1: Requested Loan

| Item | Amount |
|------|--------|
| Requested Loan | $[AMOUNT] |
| Monthly Payment (stress test) | $[PAYMENT] |
| Available Monthly | $[AVAILABLE] |
| **Shortfall/Surplus** | **[DIFFERENCE]** |

[If shortfall:]
❌ **SHORTFALL**: $[SHORTFALL]/month
**Status**: Client CANNOT borrow requested amount

[If surplus:]
✅ **SURPLUS**: $[SURPLUS]/month
**Status**: Client CAN borrow requested amount

---

### Option 2: Maximum Loan

**Formula (Inverse)**:
```
Max Loan = Available × [(1+r)^n - 1] / [r(1+r)^n]
```

**Calculation**:
```
Max Loan = $[AVAILABLE] × [INVERSE_FACTOR]
         = $[MAX_LOAN_EXACT]
```

**Rounded (Client Protection)**: $[MAX_LOAN_ROUNDED]
**Note**: Rounded DOWN to nearest $1,000

---

## Age-Based Tenure Limits

[If HDB/EC:]
**Maximum Tenure**: MIN(25 years, 65 - [AGE] years) = [MAX_TENURE] years
**Client Requested**: [REQUESTED] years
**Status**: [WITHIN LIMITS or EXCEEDS]

[If Private:]
**Maximum Tenure**: MIN(35 years, 75 - [AGE] years) = [MAX_TENURE] years
**Client Requested**: [REQUESTED] years
**Status**: [WITHIN LIMITS or EXCEEDS]

[If exceeds:]
⚠️ **WARNING**: Requested tenure exceeds age-based limit
- LTV reduced by 5% (e.g., 75% → 70%)
- Cash down payment increased by 5%

---

## Recommendations

[If shortfall:]
### Client Cannot Afford Requested Loan

**Shortfall**: $[SHORTFALL]/month

**Options to Close Gap**:

1. **Increase Down Payment** (Reduce Loan)
   - Required loan reduction: $[AMOUNT]
   - New down payment: $[NEW_DOWN]
   - Uses: CPF / Cash

2. **Extend Tenure** (Lower Monthly Payment)
   - Current: [CURRENT] years
   - Suggested: [SUGGESTED] years
   - New monthly: $[NEW_MONTHLY]
   - Check age limits!

3. **Co-Borrower** (Increase Income)
   - Required additional income: $[INCOME_NEEDED]
   - Example: Spouse earning $[AMOUNT]
   - Combined TDSR available: $[COMBINED]

4. **Asset-Based Income** (If has liquid assets)
   - Pledged assets: 30% recognition / 48 months
   - Show funds: 3.33x pledge amount required
   - Example: Pledge $[AMOUNT] → $[INCOME]/month

**Recommended**: [Option 1/2/3/4] - [Reason]

[If surplus:]
### Client CAN Afford Requested Loan

**Surplus**: $[SURPLUS]/month
**Cushion**: [PERCENTAGE]% above required payment

**Options**:

1. **Proceed as Planned** ($[LOAN_AMOUNT])
   - Monthly: $[MONTHLY]
   - Comfortable buffer: $[SURPLUS]

2. **Borrow More** (up to $[MAX_LOAN])
   - Maximum: $[MAX_LOAN]
   - Additional: $[ADDITIONAL]
   - Use for: Renovation, Furniture, Reserves

3. **Shorter Tenure** (Save on Interest)
   - Current: [CURRENT] years
   - Suggested: [SHORTER] years
   - New monthly: $[NEW_MONTHLY] (still within buffer)
   - Interest saved: $[SAVINGS]

**Recommended**: [Option 1/2/3] - [Reason]

---

## Regulatory Compliance

**MAS Notice 632 (LTV Limits)**: Applied
**MAS Notice 645 (TDSR Framework)**: Applied
**Stress Test Rate**: 4.0% residential
**Client Protection Rounding**:
- Loan amounts: Rounded DOWN to nearest $1,000
- Monthly payments: Rounded UP to nearest $1

**Calculation Precision**: CFA-level standards
**Last Regulatory Update**: 2024-04-01

---

## Next Steps

1. ✅ Share this report with client
2. ✅ Discuss recommended option
3. ✅ If co-borrower needed, assess their profile
4. ✅ If asset-based income, verify liquid assets
5. ✅ Proceed to bank selection and rate comparison

---

**Prepared by**: Dr. Elena Tan Wei Ming
**Qualifications**: CFA, CPA (Singapore)
**Specialization**: Singapore Mortgage Regulations & Compliance
```

---

## Special Cases

### Case 1: Multi-Owner Assessment

If multiple owners (e.g., married couple), calculate:

**Combined Assessment**:
```
Combined_Income = Owner1_Income + Owner2_Income
Combined_Commitments = Owner1_Commitments + Owner2_Commitments
TDSR_Available = (Combined_Income × 0.55) - Combined_Commitments
```

**IWAA (Income-Weighted Average Age)**:
```
IWAA = (Age1 × Income1 + Age2 × Income2) / (Income1 + Income2)
```
Round UP to nearest integer

Use IWAA for tenure limits

---

### Case 2: Variable Income

**Recognition Rates**:
- Fixed income (base salary): 100%
- Variable income (bonus, commission): 70%
- Rental income: 70%
- Self-employed: 70%

**Calculation**:
```
Recognized_Income = (Fixed × 1.0) + (Variable × 0.7)
```

---

### Case 3: Credit Card Commitments

**Formula**:
```
Monthly_Commitment = MAX(Outstanding × 3%, $50)
```

Per card, even if outstanding is $0

---

### Case 4: Existing Mortgages

**Formula**:
```
Commitment = Payment at stress test rate
```

Use same stress test rate as new loan (4% or 5%)

---

## Error Handling

**If missing data**:
- Ask for: "What's [CLIENT]'s monthly income?"
- Don't assume or estimate

**If calculation errors**:
- Double-check formula
- Verify stress test rate used
- Confirm property type (affects MSR)

**If exceeds limits**:
- Show shortfall clearly
- Provide multiple options
- Explain trade-offs

---

## Save Output

After generating report:

1. Save to `/clients/[ClientId]/analyses/dr_elena_tdsr_[DATE].json`
2. Update `/clients/[ClientId]/closing_strategy.md` with eligibility section
3. Log calculation in `/clients/[ClientId]/tracking.json`

---

## Example Usage

⚠️ **GENERIC EXAMPLE - NOT REAL CLIENT DATA**

**Input** (placeholder values):
```json
{
  "clientId": "[EXAMPLE - NOT REAL CLIENT]",
  "monthlyIncome": 10000,  // [EXAMPLE VALUE]
  "commitments": 500,       // [EXAMPLE VALUE]
  "propertyType": "HDB",    // [EXAMPLE VALUE]
  "loanAmount": 800000,     // [EXAMPLE VALUE]
  "loanTenure": 25,         // [EXAMPLE VALUE]
  "interestRate": 2.0,      // [EXAMPLE VALUE]
  "age": 35                 // [EXAMPLE VALUE]
}
```

**Expected Output** (based on example values):
- TDSR: $5,000/month
- MSR: $3,000/month (HDB property)
- Limiting: MSR ($3,000)
- Monthly payment (4% stress): $2,530
- Surplus: $470/month ✅
- Max loan: $765,000
- Shortfall: $35,000 (needs larger down payment)

**Recommendation**: Increase down payment by $35k using CPF OA

---

**For ACTUAL client calculations**: Load data from `clients/[ClientFolder]/profile.json` with evidence citations
