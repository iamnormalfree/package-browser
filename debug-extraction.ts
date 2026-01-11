#!/usr/bin/env tsx

import { FinancialEntityExtractor } from './src/ai/conversational/FinancialEntityExtractor.js'
import { RateStringConverter } from './src/ai/conversational/RateStringConverter.js'

const testMessage = '• Year 1: 0% + 3M SORA\n• Years 2–4: 0.28% + 3M SORA\n• Thereafter: 0.60% + 3M SORA'

console.log('🔍 DEBUG: Multi-Year Rate Structure Parsing')
console.log('=' .repeat(50))
console.log('Input Message:')
console.log(testMessage)
console.log()

async function debugExtraction() {
  const extractor = new FinancialEntityExtractor()
  const entities = await extractor.extractEntities(testMessage)

  console.log('📅 PERIODS EXTRACTED:')
  entities.periods.forEach((p, i) => {
    console.log(`  ${i+1}. Text: "${p.text}"`)
    console.log(`     Duration: ${p.duration} ${p.unit}`)
    console.log(`     Context: ${p.context}`)
    console.log(`     StartYear: ${p.startYear || 'N/A'}`)
    console.log(`     EndYear: ${p.endYear || 'N/A'}`)
    console.log(`     Confidence: ${p.confidence}`)
    console.log()
  })

  console.log('💰 RATES EXTRACTED:')
  entities.rates.forEach((r, i) => {
    console.log(`  ${i+1}. Text: "${r.text}"`)
    console.log(`     Value: ${r.value}`)
    console.log(`     Type: ${r.type}`)
    console.log(`     Confidence: ${r.confidence}`)
    console.log()
  })

  // Test rate mapping
  console.log('🔗 RATE MAPPING TEST:')
  const converter = new RateStringConverter()
  const mockInferredContext = {
    propertyType: ['Private', 'HDB'],
    loanPurpose: ['New', 'Refinance'],
    packageType: 'floating',
    clientProfile: 'standard',
    urgency: 'standard'
  }
  
  const structuredRates = await converter.convertRates(
    entities.rates,
    entities.periods,
    mockInferredContext
  )

  console.log('Structured Rates Result:')
  Object.entries(structuredRates).forEach(([year, rate]) => {
    if (rate) {
      console.log(`  ${year}: ${rate}`)
    }
  })

  // Check what's missing
  console.log('\n❌ ISSUES FOUND:')
  if (!structuredRates.year2) console.log('  - Missing Year 2 rate')
  if (!structuredRates.year3) console.log('  - Missing Year 3 rate') 
  if (!structuredRates.year4) console.log('  - Missing Year 4 rate')

  // Test the specific pattern
  console.log('\n🧪 TESTING SPECIFIC PATTERN:')
  const testPattern = /years?\s*(\d+)[-–—]\s*(\d+)/gi
  const matches = Array.from(testMessage.matchAll(testPattern))
  console.log('Pattern matches:', matches.map(m => ({
    full: m[0],
    start: m[1],
    end: m[2]
  })))
}

debugExtraction().catch(console.error)