# Message Examples and Classification System

## Overview

The Message Examples system provides a structured approach to improve AI parsing accuracy by:
1. **Storing real bank message examples** with expected outcomes
2. **Classifying incoming messages** to determine optimal parsing strategy  
3. **Validating parsing performance** against known examples
4. **Tracking changes over time** with dated examples for temporal analysis

## System Architecture

```
src/config/messageExamples.json          # Central examples repository
src/services/MessageClassificationService.ts  # Message type detection
src/services/ExamplesValidationService.ts     # Parsing accuracy validation
scripts/validate-uob-examples.ts              # Testing and validation
```

## Current Status: UOB Examples ✅

We've implemented **5 UOB examples** (dated 02/07/2025 to 12/07/2025):

### Message Types Covered:
1. **Structured Rate Sheets** (3 examples)
   - Comprehensive rate tables with multiple package sections
   - Property type splits (Pte/HDB)
   - Change indicators ("New", "Reduced")
   - Expected parsing: 20-26 packages each

2. **Promotional Campaigns** (1 example)
   - Legal subsidy promotions
   - Time-limited offers with expiry dates
   - Expected parsing: 0 packages (non-rate content)

3. **Quick Updates** (1 example) 
   - Informal banker messages
   - Single rate announcements
   - Expected parsing: 2 packages via LLM

## Key Features

### 📊 Multi-Dimensional Tagging
Each example includes comprehensive metadata:

```typescript
interface MessageTags {
  structure: 'structured' | 'semi_structured' | 'unstructured'
  content: 'rate_sheet' | 'promotional' | 'rate_update' | 'inquiry'
  complexity: 'simple' | 'moderate' | 'complex'
  packageCount: 'single' | 'multiple' | 'many'
  bankStyle: string  // 'uob_standard', 'uob_promo', 'uob_informal'
  hasNewIndicators: boolean
  hasPromotional: boolean
  timeContext: string
  isTimeSensitive?: boolean
}
```

### 🎯 Smart Classification
The `MessageClassificationService` analyzes incoming messages:
- **Pattern Recognition**: Matches against known headers, rate formats, features
- **Structure Scoring**: Evaluates formatting consistency (0.0-1.0)
- **Parser Recommendation**: Suggests optimal strategy (rule_based/LLM/hybrid)
- **Confidence Scoring**: Provides reliability indicators

### ✅ Automated Validation
The `ExamplesValidationService` tests parsing accuracy:
- **Package Count Matching**: Expected vs actual package extraction
- **Bank Detection**: Correct bank identification
- **Strategy Validation**: Optimal parser selection
- **Performance Tracking**: Processing times and success rates

## Usage Examples

### Running Validation Tests

```bash
# Full validation with parsing tests
npm run validate-examples

# Classification testing only (faster)
npm run validate-examples classify
```

### Adding New Examples

```typescript
// Add to messageExamples.json
{
  "id": "uob_rate_sheet_004",
  "date": "15/07/2025",
  "messageType": "structured_rate_sheet", 
  "tags": {
    "structure": "structured",
    "content": "rate_sheet",
    "complexity": "complex",
    "packageCount": "many"
  },
  "rawMessage": "...",
  "expectedResults": {
    "detectedBank": "UOB",
    "expectedPackageCount": 24,
    "parsingStrategy": "rule_based"
  }
}
```

### Classification in Production

```typescript
// Automatic classification in AI parser
const classification = messageClassificationService.classifyMessage(text, 'UOB')
console.log(`Detected: ${classification.primaryType}`)
console.log(`Suggested parser: ${classification.suggestedParser}`)
```

## Validation Results Format

```typescript
interface BankValidationReport {
  bankAlias: string
  totalExamples: number
  overallStats: {
    parsingSuccessRate: number      // % of successful parses
    packageCountAccuracy: number    // % with correct package count
    bankDetectionAccuracy: number   // % with correct bank detection
    strategyMatchRate: number       // % using optimal parser
    overallAccuracy: number         // Combined accuracy score
    avgProcessingTime: number       // Average processing time (ms)
  }
  messageTypeBreakdown: Array<{
    messageType: string
    successRate: number
    avgAccuracy: number
    avgPackageCount: number
  }>
}
```

## Temporal Analysis Capabilities

With dated examples, you can:

### Track Rate Changes Over Time
```typescript
// Find rate evolution patterns
const examples = getExamplesByDateRange('01/07/2025', '15/07/2025')
const rateChanges = detectRateChanges(examples)
```

### Monitor Package Updates
```typescript
// Identify new vs reduced packages
const changes = examples
  .filter(e => e.tags.hasChangeIndicators)
  .map(e => extractChangeIndicators(e.rawMessage))
```

### Bank Behavior Analysis
```typescript
// Analyze update frequency and patterns
const updateFrequency = calculateUpdateFrequency('UOB', examples)
const commonUpdateDays = findCommonUpdateDays(examples)
```

## Next Steps

### Phase 1: Expand Examples (Recommended)
1. **Add DBS examples** (rate sheets, promos, updates)
2. **Add OCBC examples** (stepdown rates, FWDTS patterns)
3. **Add HSBC examples** (premier funding messages)
4. **Add SCB examples** (priority mortgage plus)

### Phase 2: Enhanced Analysis
1. **Rate change detection** algorithms
2. **Package lifecycle tracking** 
3. **Competitive analysis** features
4. **Automated update notifications**

### Phase 3: ML Integration
1. **Pattern learning** from examples
2. **Accuracy prediction** models
3. **Parsing optimization** recommendations
4. **Anomaly detection** for unusual messages

## File Structure

```
src/config/
├── messageExamples.json          # Main examples repository
├── bankFeatures.json            # Bank-specific features (existing)
└── domainKnowledge.json         # General banking knowledge (existing)

src/services/
├── MessageClassificationService.ts  # Message type detection
└── ExamplesValidationService.ts     # Parsing validation

scripts/
└── validate-uob-examples.ts        # Validation testing

docs/
└── message-examples-system.md      # This documentation
```

## Integration with Existing System

The examples system seamlessly integrates with your current architecture:

- ✅ **AI Parser**: Enhanced with classification-driven strategy selection
- ✅ **Rule-Based Parser**: Validated against structured examples  
- ✅ **Domain Knowledge**: Complemented with real-world examples
- ✅ **Bank Features**: Cross-referenced with example patterns
- ✅ **Configuration**: Centralized with existing config files

This provides a comprehensive foundation for improving parsing accuracy and understanding bank communication patterns over time. 