/**
 * Validation script for UOB message examples
 * Run this to test parsing accuracy against known examples
 */

import { readFileSync } from 'fs'
import { join } from 'path'
import type { MessageExamples, BankMessageExample, MessageClassification } from '../src/utils/types'

// Load examples directly from file system for Node.js environment
function loadMessageExamples(): MessageExamples {
  const examplesPath = join(process.cwd(), 'src/config/messageExamples.json')
  const content = readFileSync(examplesPath, 'utf-8')
  return JSON.parse(content)
}

// Simple message classification for testing (simplified version)
function classifyMessage(text: string, bankerAlias: string): MessageClassification {
  const lines = text.split('\n').filter(line => line.trim())
  
  // Count rate lines
  const rateLineRegex = /Y\d+(-\d+)?:\s*[\d.]+%/
  const rateLines = lines.filter(line => rateLineRegex.test(line))
  
  // Check for promotional content
  const isPromotional = /promo|promotion|special|limited|offer|subsidy|cashback|bonus/i.test(text)
  
  // Check for structured format
  const hasHeaders = /^\s*\d+\s+years?\s+/im.test(text)
  const hasPropertySplits = /\(Pte\s*[>].*?\/.*?HDB\s*[>]/i.test(text)
  
  const structureScore = hasHeaders && hasPropertySplits ? 0.9 : 0.3
  
  let primaryType: 'rate_sheet' | 'promotional' | 'quick_update' | 'inquiry' = 'inquiry'
  if (isPromotional) primaryType = 'promotional'
  else if (rateLines.length > 3) primaryType = 'rate_sheet'
  else if (rateLines.length > 0) primaryType = 'quick_update'
  
  return {
    primaryType,
    confidence: 0.8,
    structureScore,
    suggestedParser: structureScore > 0.7 ? 'rule_based' : 'llm_required',
    detectedPatterns: [],
    tags: {
      structure: structureScore > 0.7 ? 'structured' : 'unstructured',
      content: primaryType === 'promotional' ? 'promotional' : 'rate_sheet',
      complexity: rateLines.length > 5 ? 'complex' : 'simple',
      packageCount: rateLines.length > 10 ? 'many' : rateLines.length > 3 ? 'multiple' : 'single',
      bankStyle: `${bankerAlias.toLowerCase()}_standard`,
      hasNewIndicators: /\s*-\s*New\s*$/im.test(text),
      hasPromotional: isPromotional,
      timeContext: 'general'
    },
    metadata: {
      textLength: text.length,
      lineCount: lines.length,
      rateLineCount: rateLines.length,
      sectionCount: (text.match(/^\s*\d+\s+years?\s+/gim) || []).length
    }
  }
}

/**
 * Main validation function
 */
async function validateUOBExamples() {
  console.log('🚀 Starting UOB Examples Validation...\n')
  
  try {
    // Load examples from file system
    console.log('📚 Loading examples...')
    const examples = loadMessageExamples()
    const uobExamples = examples.banks.UOB?.examples || []
    console.log('✅ Examples loaded successfully\n')

    // Get UOB examples for preview
    console.log(`📄 Found ${uobExamples.length} UOB examples:`)
    uobExamples.forEach((example, index) => {
      console.log(`  ${index + 1}. ${example.id} (${example.date}) - ${example.messageType}`)
      console.log(`     Expected packages: ${example.expectedResults.expectedPackageCount}`)
      console.log(`     Strategy: ${example.expectedResults.parsingStrategy}`)
    })
    console.log('')

    // Test individual example first (the comprehensive rate sheet)
    console.log('🔍 Testing first example (comprehensive rate sheet)...')
    const firstExample = uobExamples[0]
    
    if (firstExample) {
      // Test classification
      const classification = classifyMessage(
        firstExample.rawMessage, 
        'UOB'
      )
      
      console.log('📋 Classification Results:')
      console.log(`  Primary Type: ${classification.primaryType}`)
      console.log(`  Confidence: ${classification.confidence}`)
      console.log(`  Suggested Parser: ${classification.suggestedParser}`)
      console.log(`  Structure Score: ${classification.structureScore}`)
      console.log(`  Rate Lines: ${classification.metadata.rateLineCount}`)
      console.log(`  Sections: ${classification.metadata.sectionCount}`)
      console.log('')

      console.log('📊 Example Analysis:')
      console.log(`  Expected Package Count: ${firstExample.expectedResults.expectedPackageCount}`)
      console.log(`  Expected Strategy: ${firstExample.expectedResults.parsingStrategy}`)
      console.log(`  Classification Match: ${classification.suggestedParser === firstExample.expectedResults.parsingStrategy ? '✅' : '❌'}`)
      console.log('')
    }

    // Analyze all examples
    console.log('🧪 Analyzing all UOB examples...')
    let totalClassificationMatches = 0
    
    for (const example of uobExamples) {
      const classification = classifyMessage(example.rawMessage, 'UOB')
      const strategyMatch = classification.suggestedParser === example.expectedResults.parsingStrategy
      if (strategyMatch) totalClassificationMatches++
      
      console.log(`  ${example.id}: ${classification.primaryType} (${strategyMatch ? '✅' : '❌'})`)
    }

    // Display summary report
    console.log('\n📈 CLASSIFICATION ANALYSIS REPORT')
    console.log('=' .repeat(50))
    console.log(`Bank: UOB`)
    console.log(`Total Examples: ${uobExamples.length}`)
    console.log(`Generated: ${new Date().toLocaleString()}`)
    console.log('')

    console.log('📊 Classification Statistics:')
    console.log(`  Strategy Match Rate: ${(totalClassificationMatches / uobExamples.length * 100).toFixed(1)}%`)
    console.log(`  Matched: ${totalClassificationMatches}/${uobExamples.length}`)
    console.log('')

    // Group by message type
    const byType = uobExamples.reduce((acc, example) => {
      const type = example.messageType
      if (!acc[type]) acc[type] = []
      acc[type].push(example)
      return acc
    }, {} as Record<string, BankMessageExample[]>)

    console.log('📋 By Message Type:')
    Object.entries(byType).forEach(([type, examples]) => {
      const matches = examples.filter(ex => {
        const classification = classifyMessage(ex.rawMessage, 'UOB')
        return classification.suggestedParser === ex.expectedResults.parsingStrategy
      }).length
      
      console.log(`  ${type}:`)
      console.log(`    Examples: ${examples.length}`)
      console.log(`    Strategy Match Rate: ${(matches / examples.length * 100).toFixed(1)}%`)
      console.log(`    Avg Expected Packages: ${(examples.reduce((sum, ex) => sum + ex.expectedResults.expectedPackageCount, 0) / examples.length).toFixed(1)}`)
    })
    console.log('')

    // Show temporal analysis
    console.log('📅 Temporal Analysis:')
    const sortedByDate = [...uobExamples].sort((a, b) => a.date.localeCompare(b.date))
    console.log(`  Date Range: ${sortedByDate[0].date} → ${sortedByDate[sortedByDate.length - 1].date}`)
    console.log(`  Updates with "New" indicators: ${uobExamples.filter(ex => ex.tags.hasNewIndicators).length}`)
    console.log(`  Messages with emoji/casual tone: ${uobExamples.filter(ex => ex.tags.hasCasualTone).length}`)
    console.log('')

    console.log('✅ Validation complete!')
    
    // Show next steps
    console.log('\n🔄 Next Steps:')
    console.log('1. Review any failures above')
    console.log('2. Add more examples for other banks (DBS, OCBC, etc.)')
    console.log('3. Use validation results to improve parsing rules')
    console.log('4. Set up automated testing in CI/CD pipeline')

  } catch (error) {
    console.error('❌ Validation failed:', error)
    process.exit(1)
  }
}

/**
 * Quick test for message classification only
 */
async function testClassificationOnly() {
  console.log('🔍 Testing Message Classification Only...\n')
  
  try {
    const examples = loadMessageExamples()
    const uobExamples = examples.banks.UOB?.examples || []
    
    for (const example of uobExamples) {
      console.log(`\n📄 Testing: ${example.id}`)
      console.log(`Date: ${example.date} | Type: ${example.messageType}`)
      
      const classification = classifyMessage(example.rawMessage, 'UOB')
      
      console.log(`Classification:`)
      console.log(`  Type: ${classification.primaryType} (confidence: ${classification.confidence.toFixed(2)})`)
      console.log(`  Parser: ${classification.suggestedParser}`)
      console.log(`  Structure: ${classification.tags.structure} | Complexity: ${classification.tags.complexity}`)
      console.log(`  Expected packages: ${classification.tags.packageCount}`)
      console.log(`  Expected strategy: ${example.expectedResults.parsingStrategy}`)
      console.log(`  Match: ${classification.suggestedParser === example.expectedResults.parsingStrategy ? '✅' : '❌'}`)
    }
    
  } catch (error) {
    console.error('❌ Classification test failed:', error)
  }
}

// Run based on command line argument
const mode = process.argv[2] || 'full'

if (mode === 'classify') {
  testClassificationOnly()
} else {
  validateUOBExamples()
} 