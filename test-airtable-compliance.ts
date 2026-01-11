#!/usr/bin/env tsx

import { ConversationalRateParser } from './src/ai/conversational/ConversationalRateParser.js'
import { PackageValidator } from './src/ai/PackageValidator.js'

const testCases = [
  {
    name: 'SCB Premium Client Package',
    message: "For your 1.8M private condo purchase, I can do 2.85% for 3 years, then SORA+1.1% thereafter. Legal subsidy included.",
    bankerAlias: 'SCB',
    expectedFields: {
      bankName: 'Standard Chartered',
      minLoanAmount: 1800000,
      legalSubsidy: true,
      year1InterestType: 'FIXED%2.85%',
      year2InterestType: 'FIXED%2.85%', 
      year3InterestType: 'FIXED%2.85%',
      thereafterInterestType: 'RATE%3M SORA: 2.431%Spread: 1.100%'
    }
  },
  {
    name: 'DBS BUC Multi-Year Structure',
    message: `🏠 Special DBS BUC Home Loan Package: Start with 0% Loan Spread
🔥Promo Rates🔥
• Year 1: 0% + 3M SORA
• Years 2–4: 0.28% + 3M SORA
• Thereafter: 0.60% + 3M SORA`,
    bankerAlias: 'DBS',
    expectedFields: {
      bankName: 'DBS Bank',
      year1InterestType: 'FIXED%0.00%',
      year2InterestType: 'RATE%3M SORA: 2.431%Spread: 0.280%',
      year3InterestType: 'RATE%3M SORA: 2.431%Spread: 0.280%',
      year4InterestType: 'RATE%3M SORA: 2.431%Spread: 0.280%',
      thereafterInterestType: 'RATE%3M SORA: 2.431%Spread: 0.600%'
    }
  },
  {
    name: 'OCBC Stepdown Structure',
    message: `🔥Stepdown rates🔥
Package 3:
Year 1: ⭐Any size 2.50%⭐
Year 2 - 2.38%
Year 3 - 3m sora + 0.50%
Year 4 - 3m sora + 1.00%`,
    bankerAlias: 'OCBC',
    expectedFields: {
      bankName: 'OCBC Bank',
      year1InterestType: 'FIXED%2.50%',
      year2InterestType: 'FIXED%2.38%',
      year3InterestType: 'RATE%3M SORA: 2.431%Spread: 0.500%',
      year4InterestType: 'RATE%3M SORA: 2.431%Spread: 1.000%'
    }
  }
]

async function testAirtableCompliance() {
  console.log('🔍 TESTING AIRTABLE COMPLIANCE WITH FIXED PARSERS')
  console.log('=' .repeat(80))
  
  const parser = new ConversationalRateParser()
  const validator = new PackageValidator()
  
  let totalTests = 0
  let passedTests = 0
  let totalIssues = 0
  
  for (const testCase of testCases) {
    console.log(`\n📝 Testing: ${testCase.name}`)
    console.log(`📨 Message: "${testCase.message.substring(0, 50)}..."`)
    console.log(`🏦 Banker: ${testCase.bankerAlias}`)
    
    try {
      const result = await parser.parseWhatsAppMessage(testCase.message, testCase.bankerAlias)
      
      if (result.success && result.packages.length > 0) {
        const pkg = result.packages[0].extractedData
        totalTests++
        
        console.log(`\n🔍 Field Validation:`)
        
        let testPassed = true
        let testIssues = 0
        
        // Validate expected fields
        for (const [field, expectedValue] of Object.entries(testCase.expectedFields)) {
          const actualValue = (pkg as any)[field]
          
          if (actualValue === expectedValue) {
            console.log(`  ✅ ${field}: ${JSON.stringify(actualValue)}`)
          } else {
            console.log(`  ❌ ${field}: Expected ${JSON.stringify(expectedValue)}, Got ${JSON.stringify(actualValue)}`)
            testPassed = false
            testIssues++
            totalIssues++
          }
        }
        
        // Run Airtable validation
        const validation = validator.validateForAirtable(pkg)
        
        console.log(`\n📊 Airtable Validation:`)
        console.log(`  Valid: ${validation.isValid}`)
        
        if (validation.issues.length > 0) {
          console.log(`  Issues: ${validation.issues.length}`)
          validation.issues.forEach(issue => console.log(`    ❌ ${issue}`))
          testIssues += validation.issues.length
          totalIssues += validation.issues.length
        }
        
        if (validation.warnings.length > 0) {
          console.log(`  Warnings: ${validation.warnings.length}`)
          validation.warnings.forEach(warning => console.log(`    ⚠️ ${warning}`))
        }
        
        console.log(`\n📋 Summary:`)
        console.log(`  Issues Found: ${testIssues}`)
        console.log(`  Test Result: ${testPassed && validation.isValid ? '✅ PASS' : '❌ FAIL'}`)
        
        if (testPassed && validation.isValid) {
          passedTests++
        }
        
      } else {
        console.log(`❌ Parsing failed: ${result.error || 'Unknown error'}`)
        totalTests++
        totalIssues++
      }
      
    } catch (error) {
      console.log(`❌ Test error: ${error}`)
      totalTests++
      totalIssues++
    }
    
    console.log('─'.repeat(80))
  }
  
  // Final summary
  console.log(`\n🎯 FINAL AIRTABLE COMPLIANCE SUMMARY`)
  console.log('=' .repeat(80))
  console.log(`Tests Run: ${totalTests}`)
  console.log(`✅ Passed: ${passedTests}`)
  console.log(`❌ Failed: ${totalTests - passedTests}`)
  console.log(`⚠️  Total Issues: ${totalIssues}`)
  
  const accuracy = totalTests > 0 ? (passedTests / totalTests * 100).toFixed(1) : '0.0'
  console.log(`🎯 Accuracy: ${accuracy}%`)
  
  if (passedTests === totalTests && totalIssues === 0) {
    console.log(`\n🎉 ALL TESTS PASSED! NLP SYSTEM IS 100% AIRTABLE READY! 🎉`)
  } else if (accuracy === '100.0') {
    console.log(`\n🔧 Field mapping complete but minor validation warnings present`)
  } else {
    console.log(`\n🔧 Issues remain - system not yet 100% Airtable ready`)
  }
}

testAirtableCompliance().catch(console.error)