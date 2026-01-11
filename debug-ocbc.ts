#!/usr/bin/env tsx

import { FinancialEntityExtractor } from './src/ai/conversational/FinancialEntityExtractor.js'
import { RateStringConverter } from './src/ai/conversational/RateStringConverter.js'

const testMessage = `🔥Stepdown rates🔥
Package 3:
Year 1: ⭐Any size 2.50%⭐
Year 2 - 2.38%
Year 3 - 3m sora + 0.50%
Year 4 - 3m sora + 1.00%`

async function debugOCBC() {
  console.log('🔍 OCBC Stepdown Parsing Debug')
  console.log('Input:', testMessage)
  console.log()

  const extractor = new FinancialEntityExtractor()
  const entities = await extractor.extractEntities(testMessage)

  console.log('PERIODS FOUND:')
  entities.periods.forEach((p, i) => {
    console.log(`  ${i+1}. "${p.text}" Start:${p.startYear || 'N/A'} End:${p.endYear || 'N/A'} Context:${p.context}`)
  })

  console.log('\nRATES FOUND:')
  entities.rates.forEach((r, i) => {
    console.log(`  ${i+1}. "${r.text}" Value:${r.value} Type:${r.type}`)
  })

  console.log('\n🧪 Testing specific patterns:')
  console.log('Year X: pattern:', testMessage.match(/year\s*(\d+)\s*:/gi))
  console.log('Year X - pattern:', testMessage.match(/year\s*(\d+)\s*-/gi))

  // Test rate mapping
  console.log('\n🔗 RATE MAPPING:')
  const converter = new RateStringConverter()
  const mockContext = { propertyType: ['Private'], loanPurpose: ['New'] }
  
  const structuredRates = await converter.convertRates(
    entities.rates,
    entities.periods,
    mockContext
  )

  Object.entries(structuredRates).forEach(([year, rate]) => {
    if (rate) {
      console.log(`  ${year}: ${rate}`)
    }
  })
}

debugOCBC().catch(console.error)