#!/usr/bin/env tsx

import { FinancialEntityExtractor } from './src/ai/conversational/FinancialEntityExtractor.js'
import { RateStringConverter } from './src/ai/conversational/RateStringConverter.js'

const testMessage = `🏠 Special DBS BUC Home Loan Package: Start with 0% Loan Spread
🔥Promo Rates🔥
• Year 1: 0% + 3M SORA
• Years 2–4: 0.28% + 3M SORA
• Thereafter: 0.60% + 3M SORA`

async function debugDBS() {
  console.log('🔍 DBS BUC Parsing Debug')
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

debugDBS().catch(console.error)