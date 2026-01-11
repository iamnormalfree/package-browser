#!/usr/bin/env tsx

import { FinancialEntityExtractor } from './src/ai/conversational/FinancialEntityExtractor.js'

const testMessage = `For your 1.8M private condo purchase, I can do 2.85% for 3 years, then SORA+1.1% thereafter. Legal subsidy included.`

async function debugSCB() {
  console.log('🔍 SCB Test Parsing Debug')
  console.log('Input:', testMessage)
  console.log()

  const extractor = new FinancialEntityExtractor()
  const entities = await extractor.extractEntities(testMessage)

  console.log('RATES FOUND:')
  entities.rates.forEach((r, i) => {
    console.log(`  ${i+1}. "${r.text}" Value:${r.value} Type:${r.type}`)
  })

  // Debug line-by-line detection
  console.log('\n🔍 Line-by-line analysis:')
  const lines = testMessage.split('\n')
  lines.forEach((line, i) => {
    console.log(`Line ${i+1}: "${line}"`)
    if (line.includes('2.85%')) {
      console.log(`  → Contains 2.85%, context: "${line}"`)
      console.log(`  → Line includes SORA: ${line.toLowerCase().includes('sora')}`)
    }
  })
}

debugSCB().catch(console.error)