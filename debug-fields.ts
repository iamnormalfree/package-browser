#!/usr/bin/env tsx

import { ConversationalRateParser } from './src/ai/conversational/ConversationalRateParser.js'

const testMessage = `🔥Stepdown rates🔥
Package 3:
Year 1: ⭐Any size 2.50%⭐
Year 2 - 2.38%
Year 3 - 3m sora + 0.50%
Year 4 - 3m sora + 1.00%`

async function debugFields() {
  console.log('🔍 Field Mapping Debug')
  console.log('Input:', testMessage)
  console.log()

  const parser = new ConversationalRateParser()
  const result = await parser.parseWhatsAppMessage(testMessage, 'OCBC')

  if (result.success && result.packages.length > 0) {
    const pkg = result.packages[0].extractedData
    console.log('📊 All Fields in Package:')
    Object.entries(pkg).forEach(([key, value]) => {
      console.log(`  ${key}: ${JSON.stringify(value)}`)
    })
  } else {
    console.log('❌ Parsing failed')
  }
}

debugFields().catch(console.error)