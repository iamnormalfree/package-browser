# Project Brief: WhatsApp Message Parser to Airtable Sync

## 1. Project Goal

The primary objective is to parse unstructured mortgage rate sheet text from WhatsApp messages, transform it into structured data, and sync it with a dedicated Airtable base. The system must support both updating existing mortgage packages and creating new ones based on the parsed information.

## 2. Key Business Logic & Data Rules

### Airtable Schema Fields:
- **Bank**: String
- **Name**: String (Normalized, e.g., '2-Yrs Fixed', '3Yrs FixFlex-12')
- **Property Type**: Array of strings ('PTE', 'HDB', 'PTE BUC')
- **Purpose**: Array of strings ('New', 'Refinance')
- **Year 1-5, Thereafter**: Structured string (e.g., 'RATE%3M SORA: 2.431%Spread: 0.300%')
- **Lock In Period (Year)**: Number
- **Legal Subsidy**: String/Number
- **Min Loan Amount**: Number
- **Remarks**: String (for features like free conversion)
- **Additional Information**: String
- **Last updated (date)**: Date

### Core Logic:
1.  **Purpose Field Determination**:
    - If a package is identified as "BUC" (Build-Under-Construction), its `Purpose` is strictly `['New']`.
    - For all non-BUC packages, the default `Purpose` is `['New', 'Refinance']`.

2.  **Property Type Defaults**:
    - If a rate line in a message does not specify a property type, it is assumed to apply to both `HDB` and `Private`. The system must generate package variants for both.
    - BUC packages are assumed to be `Pte BUC`, as `HDB BUC` is not a standard product.

3.  **Package Name Normalization**:
    - Raw names extracted from text (e.g., "2yr fixed") must be cleaned and standardized (e.g., "2-Yrs Fixed").
    - Special package names like "2Yrs FixFlex-12" must be dynamically generated based on the lock-in period and any "free conversion" details found in the remarks.

## 3. Implementation Plan

The project will be executed in three main phases:

### Phase 1: Build a Tested and Reliable Data Pipeline
- **1.1 Create Test Suite**: Establish a Jest test suite using `public/config/messageExamples.json` to ensure parser accuracy and prevent regressions.
- **1.2 Refine Data Types**: Modify the `MortgagePackage` type in `src/utils/types.ts` to perfectly match the Airtable schema.
- **1.3 Enhance Parser**: Surgically enhance `RuleBasedParser.ts` to correctly identify BUC packages and handle implicit property types.
- **1.4 Build Normalization Service**: Create and test a `NormalizationService` to format the parser's output into the final, Airtable-ready structure, applying all business logic for naming, purpose, and property types.

### Phase 2: Build the Airtable Integration Service
- **2.1 Create Airtable Service**: Develop an `AirtableService.ts` to manage all API communication (find, update, create records).
- **2.2 Configure Credentials**: Store Airtable API keys and IDs securely in the `.env` file.

### Phase 3: Develop the Comparison & Update UI
- **3.1 Create Comparison UI**: Build a `ComparisonView.tsx` React component.
- **3.2 Implement UI Logic**: The UI will display parsed data alongside existing Airtable data, highlight differences, and provide "Update", "Create New", and "Ignore" actions for user approval.
