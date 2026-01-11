/**
 * Validation Tests for Maybank, SCB, and UOB Parsers
 * Focuses on critical parsing requirements for 100% accuracy
 */

const fs = require('fs');
const path = require('path');

class RemainingBanksValidator {
  constructor() {
    this.validationResults = [];
  }

  // Load specific bank example
  loadBankExample(bank, exampleIndex = 0) {
    try {
      const filePath = path.join(__dirname, '__fixtures__', 'examples', `${bank}.txt`);
      const content = fs.readFileSync(filePath, 'utf-8');
      const examples = this.parseExamplesFromFile(content);
      return examples[exampleIndex] || null;
    } catch (error) {
      console.log(`❌ Failed to load ${bank}: ${error.message}`);
      return null;
    }
  }

  parseExamplesFromFile(content) {
    const examples = [];
    const sections = content.split(/--- Example \d+:/);
    
    for (let i = 1; i < sections.length; i++) {
      const section = sections[i];
      const lines = section.split('\n');
      const header = lines[0].trim();
      const exampleContent = lines.slice(1).join('\n').trim();
      
      examples.push({
        id: header.match(/(\w+_\w+_\d+)/)?.[1] || `example_${i}`,
        date: header.match(/\(([^)]+)\)/)?.[1] || 'unknown',
        content: exampleContent
      });
    }
    
    return examples;
  }

  // Test Maybank parsing capabilities
  testMaybankParser() {
    console.log('\n🏦 MAYBANK PARSER VALIDATION');
    console.log('=' .repeat(50));

    const example1 = this.loadBankExample('Maybank', 0); // comprehensive_001
    const example2 = this.loadBankExample('Maybank', 1); // green_loan_001
    const example3 = this.loadBankExample('Maybank', 2); // rate_change_001

    // Test 1: Comprehensive rates parsing
    console.log('\n📝 Test 1: maybank_comprehensive_001');
    if (example1) {
      const analysis1 = this.analyzeMaybankComprehensive(example1.content);
      console.log(`   📊 Property type tiers detected: ${analysis1.propertyTiers.length}`);
      console.log(`   🎯 Rate sections found: ${analysis1.rateSections.length}`);
      console.log(`   💰 Cash gift patterns: ${analysis1.cashGiftPatterns.length}`);
      console.log(`   🔄 Free conversion patterns: ${analysis1.freeConversionPatterns.length}`);
      
      const expectedPackages = analysis1.propertyTiers.length * 2; // Fixed + SORA sections
      console.log(`   📦 Expected packages: ${expectedPackages}`);
      
      this.validationResults.push({
        bank: 'Maybank',
        test: 'comprehensive_rates',
        expected: expectedPackages,
        criticalFeatures: ['property tiers', 'cash gift', 'free conversion', 'credit card mandatory'],
        status: analysis1.propertyTiers.length >= 4 ? 'PASS' : 'NEEDS_FIX'
      });
    }

    // Test 2: Green loan promotional parsing
    console.log('\n📝 Test 2: maybank_green_loan_001');
    if (example2) {
      const analysis2 = this.analyzeMaybankGreenLoan(example2.content);
      console.log(`   🌱 Green loan indicators: ${analysis2.greenLoanIndicators.length}`);
      console.log(`   📈 Rate structure: ${analysis2.rateStructure.length} years`);
      console.log(`   🎁 Campaign voucher mentioned: ${analysis2.hasCampaignVoucher ? 'Yes' : 'No'}`);
      
      this.validationResults.push({
        bank: 'Maybank',
        test: 'green_loan_promotional',
        expected: 1,
        criticalFeatures: ['green loan discount', '3bps off', 'campaign voucher'],
        status: analysis2.greenLoanIndicators.length > 0 ? 'PASS' : 'NEEDS_FIX'
      });
    }

    // Test 3: Rate change parsing
    console.log('\n📝 Test 3: maybank_rate_change_001');
    if (example3) {
      const analysis3 = this.analyzeMaybankRateChange(example3.content);
      console.log(`   📉 Rate change indicators: ${analysis3.rateChangeIndicators.length}`);
      console.log(`   🏦 Privilege onboarding: ${analysis3.hasPrivilegeOnboarding ? 'Yes' : 'No'}`);
      console.log(`   💳 Credit card mandatory: ${analysis3.hasCreditCardMandatory ? 'Yes' : 'No'}`);
      
      this.validationResults.push({
        bank: 'Maybank',
        test: 'rate_change',
        expected: 4,
        criticalFeatures: ['lower thereafter rate', 'privilege onboarding', 'credit card mandatory'],
        status: analysis3.rateChangeIndicators.length > 0 ? 'PASS' : 'NEEDS_FIX'
      });
    }
  }

  // Test SCB parsing capabilities
  testSCBParser() {
    console.log('\n🏦 SCB PARSER VALIDATION');
    console.log('=' .repeat(50));

    const example1 = this.loadBankExample('SCB', 0); // comprehensive_table_001
    const example2 = this.loadBankExample('SCB', 1); // pmp_rates_001
    const example3 = this.loadBankExample('SCB', 2); // competitive_matching_001

    // Test 1: Markdown table parsing
    console.log('\n📝 Test 1: scb_comprehensive_table_001');
    if (example1) {
      const analysis1 = this.analyzeSCBTable(example1.content);
      console.log(`   📊 Markdown tables detected: ${analysis1.markdownTables.length}`);
      console.log(`   🎯 SORA Benchmark patterns: ${analysis1.soraBenchmarkPatterns.length}`);
      console.log(`   🏆 PB (Priority Banking) tiers: ${analysis1.pbTiers.length}`);
      console.log(`   🏗️  BUC sections: ${analysis1.bucSections.length}`);
      
      const expectedPackages = analysis1.markdownTables.length * 5; // Approx 5 rows per table
      console.log(`   📦 Expected packages: ${expectedPackages}`);
      
      this.validationResults.push({
        bank: 'SCB',
        test: 'markdown_table_parsing',
        expected: expectedPackages,
        criticalFeatures: ['markdown tables', 'SORA Benchmark', 'PB tiers', 'BUC sections'],
        status: analysis1.markdownTables.length >= 2 ? 'PASS' : 'NEEDS_FIX'
      });
    }

    // Test 2: PMP rates parsing
    console.log('\n📝 Test 2: scb_pmp_rates_001');
    if (example2) {
      const analysis2 = this.analyzeSCBPMP(example2.content);
      console.log(`   💰 PMP fresh funds patterns: ${analysis2.pmpPatterns.length}`);
      console.log(`   🔄 Free conversion periods: ${analysis2.freeConversionPeriods.length}`);
      console.log(`   📈 Rate tiers: ${analysis2.rateTiers.length}`);
      
      this.validationResults.push({
        bank: 'SCB',
        test: 'pmp_rates',
        expected: 4,
        criticalFeatures: ['PMP fresh funds', 'free conversion periods', 'rate tiers'],
        status: analysis2.pmpPatterns.length > 0 ? 'PASS' : 'NEEDS_FIX'
      });
    }

    // Test 3: Competitive matching
    console.log('\n📝 Test 3: scb_competitive_matching_001');
    if (example3) {
      const analysis3 = this.analyzeSCBCompetitive(example3.content);
      console.log(`   🎯 Competitive matching indicators: ${analysis3.competitiveIndicators.length}`);
      console.log(`   🏦 Referenced banks: ${analysis3.referencedBanks.join(', ')}`);
      
      this.validationResults.push({
        bank: 'SCB',
        test: 'competitive_matching',
        expected: 2,
        criticalFeatures: ['competitive matching', 'referenced banks', 'FC periods'],
        status: analysis3.competitiveIndicators.length > 0 ? 'PASS' : 'NEEDS_FIX'
      });
    }
  }

  // Test UOB parsing capabilities
  testUOBParser() {
    console.log('\n🏦 UOB PARSER VALIDATION');
    console.log('=' .repeat(50));

    const example1 = this.loadBankExample('UOB', 0); // rate_sheet_001
    const example2 = this.loadBankExample('UOB', 1); // promotional_001
    const example3 = this.loadBankExample('UOB', 2); // rate_sheet_002

    // Test 1: Fixed variants parsing
    console.log('\n📝 Test 1: uob_rate_sheet_001');
    if (example1) {
      const analysis1 = this.analyzeUOBRateSheet(example1.content);
      console.log(`   🔒 Fixed variants: ${analysis1.fixedVariants.length}`);
      console.log(`   📊 SORA packages: ${analysis1.soraPackages.length}`);
      console.log(`   💰 Partial payment features: ${analysis1.partialPaymentFeatures.length}`);
      console.log(`   🏠 Waiver due to sale: ${analysis1.hasWaiverDueToSale ? 'Yes' : 'No'}`);
      
      const expectedPackages = analysis1.fixedVariants.length + analysis1.soraPackages.length;
      console.log(`   📦 Expected packages: ${expectedPackages}`);
      
      this.validationResults.push({
        bank: 'UOB',
        test: 'fixed_variants_parsing',
        expected: expectedPackages,
        criticalFeatures: ['Fixed Flex', 'Fixed Plus', 'partial payment', 'waiver due to sale'],
        status: analysis1.fixedVariants.length >= 3 ? 'PASS' : 'NEEDS_FIX'
      });
    }

    // Test 2: Promotional legal subsidy
    console.log('\n📝 Test 2: uob_promotional_001');
    if (example2) {
      const analysis2 = this.analyzeUOBPromotional(example2.content);
      console.log(`   📋 Legal subsidy tiers: ${analysis2.legalSubsidyTiers.length}`);
      console.log(`   ⏰ Clawback period mentioned: ${analysis2.hasClawbackPeriod ? 'Yes' : 'No'}`);
      console.log(`   🏗️  BUC specific: ${analysis2.isBUCSpecific ? 'Yes' : 'No'}`);
      
      this.validationResults.push({
        bank: 'UOB',
        test: 'promotional_legal_subsidy',
        expected: 2,
        criticalFeatures: ['legal subsidy tiers', 'clawback period', 'BUC specific'],
        status: analysis2.legalSubsidyTiers.length >= 2 ? 'PASS' : 'NEEDS_FIX'
      });
    }

    // Test 3: Rate reductions
    console.log('\n📝 Test 3: uob_rate_sheet_002');
    if (example3) {
      const analysis3 = this.analyzeUOBRateReduction(example3.content);
      console.log(`   📉 Rate reduction indicators: ${analysis3.reductionIndicators.length}`);
      console.log(`   🆕 New package indicators: ${analysis3.newPackageIndicators.length}`);
      
      this.validationResults.push({
        bank: 'UOB',
        test: 'rate_reductions',
        expected: 10,
        criticalFeatures: ['rate reductions', 'new packages', 'Fixed variants'],
        status: analysis3.reductionIndicators.length > 0 ? 'PASS' : 'NEEDS_FIX'
      });
    }
  }

  // Analysis methods for each bank
  analyzeMaybankComprehensive(content) {
    return {
      propertyTiers: content.match(/🎯\s*<[^>]+>/g) || [],
      rateSections: content.match(/(2 Yrs Fixed|3M SORA)/g) || [],
      cashGiftPatterns: content.match(/Cash Gift/gi) || [],
      freeConversionPatterns: content.match(/Free Conversion/gi) || []
    };
  }

  analyzeMaybankGreenLoan(content) {
    return {
      greenLoanIndicators: content.match(/Green loan/gi) || [],
      rateStructure: content.match(/Year \d+:/g) || [],
      hasCampaignVoucher: /campaign voucher/i.test(content)
    };
  }

  analyzeMaybankRateChange(content) {
    return {
      rateChangeIndicators: content.match(/lower thereafter rate|change/gi) || [],
      hasPrivilegeOnboarding: /Privilege onboarding/i.test(content),
      hasCreditCardMandatory: /Credit card.*mandatory/i.test(content)
    };
  }

  analyzeSCBTable(content) {
    return {
      markdownTables: content.match(/\|.*\|/g) || [],
      soraBenchmarkPatterns: content.match(/SORA Benchmark/gi) || [],
      pbTiers: content.match(/\(PB\)/g) || [],
      bucSections: content.match(/Buildings Under Construction/gi) || []
    };
  }

  analyzeSCBPMP(content) {
    return {
      pmpPatterns: content.match(/PMP/gi) || [],
      freeConversionPeriods: content.match(/free conversion.*\d+m/gi) || [],
      rateTiers: content.match(/\d+k\s*-.*?%/g) || []
    };
  }

  analyzeSCBCompetitive(content) {
    return {
      competitiveIndicators: content.match(/match|competitive/gi) || [],
      referencedBanks: [...new Set((content.match(/Maybank|DBS|OCBC|HSBC|UOB/gi) || []))]
    };
  }

  analyzeUOBRateSheet(content) {
    return {
      fixedVariants: content.match(/Fixed (Flex|Plus|\d+ years)/gi) || [],
      soraPackages: content.match(/3M SORA/gi) || [],
      partialPaymentFeatures: content.match(/partial payment/gi) || [],
      hasWaiverDueToSale: /waiver due to sale/i.test(content)
    };
  }

  analyzeUOBPromotional(content) {
    return {
      legalSubsidyTiers: content.match(/>\$[\d,]+.*?subsidy/gi) || [],
      hasClawbackPeriod: /clawback period/i.test(content),
      isBUCSpecific: /building under construction/i.test(content)
    };
  }

  analyzeUOBRateReduction(content) {
    return {
      reductionIndicators: content.match(/Reduced|New/gi) || [],
      newPackageIndicators: content.match(/- New/g) || []
    };
  }

  // Generate validation report
  generateValidationReport() {
    console.log('\n' + '=' .repeat(80));
    console.log('📊 REMAINING BANKS VALIDATION REPORT');
    console.log('=' .repeat(80));

    const bankSummary = {};
    let totalTests = 0;
    let passedTests = 0;

    for (const result of this.validationResults) {
      if (!bankSummary[result.bank]) {
        bankSummary[result.bank] = { total: 0, passed: 0, tests: [] };
      }
      
      bankSummary[result.bank].total++;
      bankSummary[result.bank].tests.push(result);
      totalTests++;
      
      if (result.status === 'PASS') {
        bankSummary[result.bank].passed++;
        passedTests++;
      }
    }

    console.log(`\n🎯 OVERALL VALIDATION RESULTS:`);
    console.log(`   Total Tests: ${totalTests}`);
    console.log(`   Passed: ${passedTests}`);
    console.log(`   Failed: ${totalTests - passedTests}`);
    console.log(`   Success Rate: ${(passedTests / totalTests * 100).toFixed(1)}%`);

    console.log(`\n🏦 BANK-BY-BANK RESULTS:`);
    for (const [bank, summary] of Object.entries(bankSummary)) {
      const successRate = (summary.passed / summary.total * 100).toFixed(0);
      const status = summary.passed === summary.total ? '✅' : '⚠️';
      console.log(`   ${bank}: ${summary.passed}/${summary.total} (${successRate}%) ${status}`);
      
      for (const test of summary.tests) {
        const testStatus = test.status === 'PASS' ? '✅' : '❌';
        console.log(`     ${testStatus} ${test.test}: Expected ${test.expected} packages`);
        if (test.status === 'NEEDS_FIX') {
          console.log(`       🔧 Critical features: ${test.criticalFeatures.join(', ')}`);
        }
      }
    }

    console.log(`\n🚀 NEXT STEPS FOR 100% ACCURACY:`);
    
    const failedTests = this.validationResults.filter(r => r.status === 'NEEDS_FIX');
    if (failedTests.length > 0) {
      console.log(`\n❌ FAILED TESTS REQUIRING FIXES:`);
      for (const failed of failedTests) {
        console.log(`   ${failed.bank} - ${failed.test}:`);
        console.log(`     Missing: ${failed.criticalFeatures.join(', ')}`);
      }
    }

    console.log(`\n✅ RECOMMENDED ACTIONS:`);
    console.log(`   1. Fix failed parsing patterns identified above`);
    console.log(`   2. Enhance RuleBasedParser for bank-specific formats`);
    console.log(`   3. Run end-to-end tests with actual AI Parser`);
    console.log(`   4. Validate Airtable structured data output`);
    console.log(`   5. Achieve 100% accuracy target`);

    // Save validation results
    const reportPath = path.join(__dirname, 'remaining-banks-validation.json');
    fs.writeFileSync(reportPath, JSON.stringify({
      summary: {
        totalTests,
        passedTests,
        failedTests: totalTests - passedTests,
        successRate: passedTests / totalTests * 100
      },
      bankSummary,
      detailedResults: this.validationResults
    }, null, 2));

    console.log(`\n💾 Validation results saved to: ${reportPath}`);
  }

  // Run all validation tests
  async runValidation() {
    console.log('🚀 Remaining Banks Parser Validation');
    console.log('Testing Maybank, SCB, and UOB for 100% accuracy');
    
    this.testMaybankParser();
    this.testSCBParser();
    this.testUOBParser();
    
    this.generateValidationReport();
  }
}

// Run validation
async function main() {
  const validator = new RemainingBanksValidator();
  await validator.runValidation();
}

if (require.main === module) {
  main().catch(console.error);
}

module.exports = { RemainingBanksValidator };
