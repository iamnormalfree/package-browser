#!/usr/bin/env tsx

import { FinancialEntityExtractor } from './src/ai/conversational/FinancialEntityExtractor.js'
import { RateStringConverter } from './src/ai/conversational/RateStringConverter.js'

const testMessage = `🏠 Special DBS BUC Home Loan Package: Start with 0% Loan Spread
🔥Promo Rates🔥
• Year 1: 0% + 3M SORA
• Years 2–4: 0.28% + 3M SORA
• Thereafter: 0.60% + 3M SORA`

async function debugMapping() {
  console.log('🔍 Detailed Rate Mapping Debug')
  console.log('Input:', testMessage.replace(/\n/g, '\\n'))
  console.log()

  const extractor = new FinancialEntityExtractor()
  const entities = await extractor.extractEntities(testMessage)

  console.log('PERIODS (sorted by start year):')
  const sortedPeriods = [...entities.periods].sort((a, b) => {
    if (a.context === 'thereafter') return 1
    if (b.context === 'thereafter') return -1
    if (a.startYear && b.startYear) return a.startYear - b.startYear
    return a.duration - b.duration
  })
  
  sortedPeriods.forEach((p, i) => {
    console.log(`  ${i}. "${p.text}" Context:${p.context} Start:${p.startYear || 'N/A'} End:${p.endYear || 'N/A'}`)
  })

  console.log('\nRATES:')
  entities.rates.forEach((r, i) => {
    console.log(`  ${i}. "${r.text}" Value:${r.value} Type:${r.type}`)
  })

  console.log('\n🔗 Manual mapping logic:')
  let rateIndex = 0
  const mapping: any = {}
  
  for (const period of sortedPeriods) {
    console.log(`\nProcessing period: "${period.text}" (context: ${period.context})`)
    console.log(`Current rateIndex: ${rateIndex}, Available rates: ${entities.rates.length}`)
    
    if (period.context === 'rate_period' && rateIndex < entities.rates.length) {
      const rate = entities.rates[rateIndex]
      console.log(`  → Assigning rate ${rateIndex}: "${rate.text}" (${rate.value}, ${rate.type})`)
      
      if (period.startYear && period.endYear) {
        for (let year = period.startYear; year <= period.endYear; year++) {
          if (!mapping[`year${year}`]) {
            mapping[`year${year}`] = rate
            console.log(`    → Mapped to year${year}`)
          }
        }
        rateIndex++
        console.log(`  → Incremented rateIndex to ${rateIndex}`)
      }
    } else if (period.context === 'thereafter' && rateIndex < entities.rates.length) {
      const rate = entities.rates[rateIndex]
      console.log(`  → Assigning thereafter rate: "${rate.text}"`)
      mapping.thereafter = rate
      rateIndex++
    }
  }
  
  console.log('\n📊 Final mapping:')
  Object.entries(mapping).forEach(([key, rate]: [string, any]) => {
    console.log(`  ${key}: ${rate.text} (${rate.value}, ${rate.type})`)
  })
}

debugMapping().catch(console.error)