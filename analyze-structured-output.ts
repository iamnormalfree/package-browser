#!/usr/bin/env tsx

import { ConversationalRateParser } from './src/ai/conversational/ConversationalRateParser.js'

interface AnalysisResult {
  testName: string
  input: string
  expectedOutput: any
  actualOutput: any
  issues: string[]
  criticalMissing: string[]
  dataQuality: 'PASS' | 'FAIL'
}

const criticalTestCases = [
  {
    name: "DBS BUC Multi-Year Structure",
    message: "🏠 Special DBS BUC Home Loan Package: Start with 0% Loan Spread\n🔥Promo Rates🔥\n• Year 1: 0% + 3M SORA\n• Years 2–4: 0.28% + 3M SORA\n• Thereafter: 0.60% + 3M SORA",
    banker: "DBS",
    expected: {
      bankName: "DBS Bank",
      packageName: "DBS BUC Special Package",
      propertyType: ["Private", "HDB"],
      loanType: ["New", "Refinance"],
      year1: "RATE%3M SORA: 2.431%Spread: 0.000%",
      year2: "RATE%3M SORA: 2.431%Spread: 0.280%", 
      year3: "RATE%3M SORA: 2.431%Spread: 0.280%",
      year4: "RATE%3M SORA: 2.431%Spread: 0.280%",
      thereafter: "RATE%3M SORA: 2.431%Spread: 0.600%",
      minLoanAmount: 1500000, // Typical BUC minimum
      lockInPeriod: 0, // BUC typically no lock-in
      legalSubsidy: undefined,
      fireBenchmark: undefined
    }
  },
  {
    name: "OCBC Stepdown Structure",
    message: "🔥Stepdown rates🔥\nPackage 3:\nYear 1: ⭐Any size 2.50%⭐\nYear 2 - 2.38%\nYear 3 - 3m sora + 0.50%\nYear 4 - 3m sora + 1.00%",
    banker: "OCBC", 
    expected: {
      bankName: "OCBC Bank",
      packageName: "OCBC Stepdown Package",
      propertyType: ["Private", "HDB"],
      loanType: ["New", "Refinance"],
      year1: "FIXED%2.50%",
      year2: "FIXED%2.38%",
      year3: "RATE%3M SORA: 2.431%Spread: 0.500%",
      year4: "RATE%3M SORA: 2.431%Spread: 1.000%",
      thereafter: undefined,
      minLoanAmount: 0, // "Any size" means no minimum
      lockInPeriod: 2, // Typical stepdown lock-in
      legalSubsidy: undefined,
      fireBenchmark: undefined
    }
  },
  {
    name: "SCB Premium Client Package",
    message: "For your 1.8M private condo purchase, I can do 2.85% for 3 years, then SORA+1.1% thereafter. Legal subsidy included.",
    banker: "SCB",
    expected: {
      bankName: "Standard Chartered",
      packageName: "SCB Premium Fixed-Float Package", 
      propertyType: ["Private"],
      loanType: ["New"],
      year1: "FIXED%2.85%",
      year2: "FIXED%2.85%",
      year3: "FIXED%2.85%",
      year4: undefined,
      thereafter: "RATE%3M SORA: 2.431%Spread: 1.100%",
      minLoanAmount: 1800000,
      lockInPeriod: 2, // Typical for fixed packages
      legalSubsidy: "Free",
      fireBenchmark: undefined
    }
  }
]

async function analyzeStructuredOutput(): Promise<void> {
  console.log('🔍 ANALYZING STRUCTURED DATA QUALITY FOR AIRTABLE\n')
  console.log('=' .repeat(70))
  
  const parser = new ConversationalRateParser()
  const results: AnalysisResult[] = []
  
  for (const testCase of criticalTestCases) {
    console.log(`\n📝 Testing: ${testCase.name}`)
    console.log(`📨 Message: "${testCase.message.substring(0, 60)}..."`)
    
    try {
      const result = await parser.parseWhatsAppMessage(testCase.message, testCase.banker)
      
      if (!result.success || !result.packages || result.packages.length === 0) {
        console.log('❌ CRITICAL FAILURE: No packages extracted')
        continue
      }
      
      const actualPkg = result.packages[0].extractedData
      const expected = testCase.expected
      const issues: string[] = []
      const criticalMissing: string[] = []
      
      // Analyze each critical field
      console.log('\n🔍 Field Analysis:')
      
      // Bank Name
      if (actualPkg.bank !== expected.bankName) {
        issues.push(`Bank name mismatch: expected "${expected.bankName}", got "${actualPkg.bank}"`)
        console.log(`  ❌ Bank: Expected "${expected.bankName}", Got "${actualPkg.bank}"`)
      } else {
        console.log(`  ✅ Bank: ${actualPkg.bank}`)
      }
      
      // Property Type  
      const expectedPropTypes = JSON.stringify(expected.propertyType?.sort())
      const actualPropTypes = JSON.stringify(actualPkg.propertyType?.sort())
      if (expectedPropTypes !== actualPropTypes) {
        issues.push(`Property type mismatch: expected ${expectedPropTypes}, got ${actualPropTypes}`)
        console.log(`  ❌ Property: Expected ${expectedPropTypes}, Got ${actualPropTypes}`)
      } else {
        console.log(`  ✅ Property: ${actualPropTypes}`)
      }
      
      // Rate Structure - This is CRITICAL
      const rateFields = ['year1', 'year2', 'year3', 'year4', 'thereafter']
      console.log('\n📊 Rate Structure Analysis:')
      
      for (const field of rateFields) {
        const expectedRate = expected[field as keyof typeof expected]
        const actualRate = actualPkg[field as keyof typeof actualPkg]
        
        if (expectedRate && !actualRate) {
          criticalMissing.push(`Missing ${field}: Expected "${expectedRate}"`)
          console.log(`  ❌ ${field}: MISSING (Expected: "${expectedRate}")`)
        } else if (expectedRate && actualRate !== expectedRate) {
          issues.push(`${field} mismatch: expected "${expectedRate}", got "${actualRate}"`)
          console.log(`  ⚠️  ${field}: Expected "${expectedRate}", Got "${actualRate}"`)
        } else if (expectedRate) {
          console.log(`  ✅ ${field}: ${actualRate}`)
        } else {
          console.log(`  ➖ ${field}: Not expected (Got: ${actualRate || 'none'})`)
        }
      }
      
      // Minimum Loan Amount
      if (expected.minLoanAmount && actualPkg.minLoanAmount !== expected.minLoanAmount) {
        issues.push(`Min loan mismatch: expected ${expected.minLoanAmount}, got ${actualPkg.minLoanAmount}`)
        console.log(`  ❌ Min Loan: Expected ${expected.minLoanAmount?.toLocaleString()}, Got ${actualPkg.minLoanAmount?.toLocaleString()}`)
      } else {
        console.log(`  ✅ Min Loan: ${actualPkg.minLoanAmount?.toLocaleString() || 'Not specified'}`)
      }
      
      // Lock-in Period
      if (expected.lockInPeriod !== undefined && actualPkg.lockInPeriod !== expected.lockInPeriod) {
        issues.push(`Lock-in mismatch: expected ${expected.lockInPeriod}, got ${actualPkg.lockInPeriod}`)
        console.log(`  ❌ Lock-in: Expected ${expected.lockInPeriod} years, Got ${actualPkg.lockInPeriod} years`)
      } else {
        console.log(`  ✅ Lock-in: ${actualPkg.lockInPeriod || 0} years`)
      }
      
      // Legal Subsidy
      if (expected.legalSubsidy && actualPkg.legalSubsidy !== expected.legalSubsidy) {
        issues.push(`Legal subsidy mismatch: expected "${expected.legalSubsidy}", got "${actualPkg.legalSubsidy}"`)
        console.log(`  ❌ Legal Subsidy: Expected "${expected.legalSubsidy}", Got "${actualPkg.legalSubsidy}"`)
      } else if (expected.legalSubsidy) {
        console.log(`  ✅ Legal Subsidy: ${actualPkg.legalSubsidy}`)
      }
      
      // Data Quality Assessment
      const dataQuality: 'PASS' | 'FAIL' = criticalMissing.length > 0 ? 'FAIL' : 'PASS'
      
      console.log(`\n📋 Summary:`)
      console.log(`  Issues Found: ${issues.length}`)
      console.log(`  Critical Missing: ${criticalMissing.length}`)
      console.log(`  Data Quality: ${dataQuality === 'PASS' ? '✅ PASS' : '❌ FAIL'}`)
      
      results.push({
        testName: testCase.name,
        input: testCase.message,
        expectedOutput: expected,
        actualOutput: actualPkg,
        issues,
        criticalMissing,
        dataQuality
      })
      
    } catch (error) {
      console.log(`❌ PARSING ERROR: ${error}`)
      results.push({
        testName: testCase.name,
        input: testCase.message,
        expectedOutput: testCase.expected,
        actualOutput: null,
        issues: [`Parsing failed: ${error}`],
        criticalMissing: ['Complete parsing failure'],
        dataQuality: 'FAIL'
      })
    }
    
    console.log('\n' + '─'.repeat(70))
  }
  
  // Final Summary
  console.log('\n🎯 AIRTABLE DATA QUALITY SUMMARY')
  console.log('=' .repeat(70))
  
  const passCount = results.filter(r => r.dataQuality === 'PASS').length
  const failCount = results.filter(r => r.dataQuality === 'FAIL').length
  const totalIssues = results.reduce((sum, r) => sum + r.issues.length, 0)
  const totalCritical = results.reduce((sum, r) => sum + r.criticalMissing.length, 0)
  
  console.log(`Tests Run: ${results.length}`)
  console.log(`✅ Passed: ${passCount}`)
  console.log(`❌ Failed: ${failCount}`)
  console.log(`⚠️  Total Issues: ${totalIssues}`)
  console.log(`🚨 Critical Missing Fields: ${totalCritical}`)
  
  const overallQuality = failCount === 0 ? '100% READY' : 'NOT READY'
  console.log(`\n🎯 AIRTABLE READINESS: ${overallQuality}`)
  
  if (failCount > 0) {
    console.log('\n🔧 REQUIRED FIXES:')
    results.forEach(result => {
      if (result.dataQuality === 'FAIL') {
        console.log(`\n📝 ${result.testName}:`)
        result.criticalMissing.forEach(issue => console.log(`  🚨 ${issue}`))
        result.issues.slice(0, 3).forEach(issue => console.log(`  ⚠️  ${issue}`))
      }
    })
  }
}

// Run the analysis
analyzeStructuredOutput().catch(console.error)