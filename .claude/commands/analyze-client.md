Analyze mortgage client profile and recommend best bank packages from bank-comparisons-manual/.

## ⚠️ DATA VERIFICATION CHECKPOINT (Run FIRST)

**CRITICAL**: Before analyzing client, verify you have ACTUAL data:

**Question**: Do I have a real client with existing data?

**If YES** (client folder exists):
1. Read `clients/[ClientFolder]/profile.json`
2. Extract ACTUAL values (currentBank, currentRate, loanAmount, etc.)
3. Cite source in analysis: `[Source: profile.json:LINE]`
4. Proceed with analysis

**If NO** (new client or generic analysis):
1. Ask user for required data
2. OR use clearly labeled generic placeholders
3. NEVER fabricate client-specific details
4. NEVER mix real client names with fake data

**Evidence Rule**: Every client-specific claim must have source citation.

---

## Rate Data Source

**PRIMARY SOURCE**: `bank-comparisons-manual.md/` folder
- All bank rates are stored as `.md` files (dbs.md, uob.md, hsbc.md, etc.)
- Contains WhatsApp messages from bankers with latest packages
- Format: Rate, lock-in, min loan, features (FC12, WDTS), cash rebates
- **This is the single source of truth for rate recommendations**

**Alternative**: Airtable (if synced via Chrome extension)
- But bank-comparisons-manual/ is authoritative for analysis

---

## Your Task

1. **Receive Client Profile** from user (JSON or natural language)

2. **Parse All Bank Rates**
   - Read all `.md` files from `bank-comparisons-manual.md/` directory
   - Extract package details: rates, lock-in, min loan, features, cash rebates

3. **Filter Eligible Packages**
   - Property type match (HDB/Private in package description)
   - Min loan amount ≤ client's loan amount
   - Purchase type match (refinancing rebates if applicable)
   - **CRITICAL**: If refinancing, EXCLUDE current bank (refinancing = switching banks, not repricing)
   ```javascript
   if (purchaseType === 'Refinancing' && currentBank) {
     packages = packages.filter(pkg => pkg.bankName !== currentBank)
   }
   // Reason: Refinancing = switching to OTHER banks (client has decided to switch)
   // Note: If client wanted to stay with current bank, that would be repricing (different workflow)
   // This command is ONLY for refinancing = show competing banks only
   ```

4. **Calculate 2-Year Net Cost**
   ```
   Total Interest (2Y) = Loan × Year1Rate × 1 + Loan × Year2Rate × 1
   Cash Rebate = Extract from package (based on loan amount tier)
   Net Cost = Total Interest - Cash Rebate
   ```

5. **Rank & Select Top 3**
   - Sort by Net Cost ascending
   - Take top 3 packages

6. **If Refinancing: Compare vs Current Bank**
   ```
   Current Cost (2Y) = Loan × CurrentRate × 2
   Savings = Current Cost - Recommended Net Cost
   Breakeven Period = Switching Costs ÷ Annual Savings
   ```

7. **Generate WhatsApp Message**
   ```
   📊 MORTGAGE ANALYSIS
   Date: [TODAY] | Valid: 5 days

   YOUR PROFILE:
   • Loan: $[AMOUNT] | Property: [TYPE]

   [If refinancing ONLY - show current bank separately:]
   📍 CURRENT BANK (For Comparison Only):
   [BANK] [RATE]%
   NET COST (2Y): $[CURRENT_NET_COST]
   ⚠️ Not recommended (refinancing = switching banks)

   ---

   🏆 RECOMMENDED (Other Banks):

   1️⃣ [BANK_OBFUSCATED] [PACKAGE] ⭐
   Rate: [RATE]% | Lock-in: [YEARS]yr
   Total Interest (2Y): $[AMOUNT]
   Cash Rebate: -$[AMOUNT]
   NET COST: $[NET]
   💰 SAVES YOU: $[SAVINGS] vs current bank

   Why This Package:
   • Lowest net cost across all 8 banks
   • [Key features: FC12, partial payment, etc.]
   • [Specific advantages for client profile]

   2️⃣ [ALT1] - NET: $[AMOUNT] (+$[DIFF] vs top)
   3️⃣ [ALT2] - NET: $[AMOUNT] (+$[DIFF] vs top)

   Next Steps:
   1. Confirm package by [DATE]
   2. Prepare documents (see attached checklist)
   3. Submit application

   Questions? [YOUR_CONTACT]
   ⏰ Expires: [DATE+5days]
   ```

8. **Obfuscate Bank Names** (for client sharing)
   DBS→D***S, UOB→U**B, HSBC→H**C, OCBC→O**B, SCB→S**B

9. **Output**
   - Show WhatsApp message
   - Offer to generate PDF
   - Save analysis JSON for records

## Example Format

⚠️ **IMPORTANT**: Use ACTUAL client data from `clients/[ClientFolder]/profile.json`

**NEVER fabricate client details**. If client data exists, cite source:
```
[Source: clients/JustinYang_0230/profile.json:29]
currentBank: "OCBC"
```

**Generic example structure** (if no actual client):
```json
{
  "loanAmount": 800000,
  "propertyType": "HDB",
  "purchaseType": "Refinancing",
  "currentBank": "[Load from profile.json - do not fabricate]",
  "currentRate": "[Load from profile.json - do not fabricate]"
}
```

Expected Output: Top 3 packages with net cost comparison + savings vs current bank
