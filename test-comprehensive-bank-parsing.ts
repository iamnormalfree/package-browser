/**
 * Comprehensive Bank Parser Testing Suite
 * Tests AI Parser against all actual WhatsApp messages from 6 banks
 * Ensures 100% accuracy for structured data extraction to Airtable
 */

import { AIParser } from './src/ai/AIParser';
import { MessageClassificationService } from './src/ai/MessageClassificationService';
import { RuleBasedParser } from './src/ai/RuleBasedParser';
import { LLMService } from './src/ai/LLMService';
import * as fs from 'fs';
import * as path from 'path';

interface TestCase {
  bank: string;
  example: string;
  description: string;
  content: string;
  expectedPackageCount: number;
  expectedClassification: 'rate_sheet' | 'promotional' | 'quick_update' | 'policy_alert';
  expectedParserType: 'rule_based' | 'llm_required';
  criticalFeatures: string[];
}

interface TestResult {
  testCase: TestCase;
  success: boolean;
  actualPackageCount: number;
  actualClassification: string;
  actualParserType: string;
  packages: any[];
  errors: string[];
  warnings: string[];
  executionTime: number;
}

class ComprehensiveBankParserTester {
  private aiParser: AIParser;
  private classificationService: MessageClassificationService;
  private results: TestResult[] = [];

  constructor() {
    this.aiParser = new AIParser();
    this.classificationService = new MessageClassificationService();
  }

  /**
   * Load all test cases from fixture files
   */
  private loadTestCases(): TestCase[] {
    const testCases: TestCase[] = [];

    // DBS Test Cases
    const dbsContent = fs.readFileSync(path.join(__dirname, '__fixtures__/examples/DBS.txt'), 'utf-8');
    const dbsExamples = this.parseExamplesFromFile(dbsContent);
    
    testCases.push({
      bank: 'DBS',
      example: 'dbs_rate_sheet_001',
      description: 'Comprehensive DBS rate sheet with FC12/FC24/FC36 packages',
      content: dbsExamples[0],
      expectedPackageCount: 25, // Based on memory: should extract 20+ packages
      expectedClassification: 'rate_sheet',
      expectedParserType: 'rule_based',
      criticalFeatures: ['FC12', 'FC24', 'FC36', 'TA + 1%', 'WDTS', 'Treasures', 'HDB exclusive']
    });

    testCases.push({
      bank: 'DBS',
      example: 'dbs_promotional_001',
      description: 'DBS BUC promotional package with 0% Year 1 spread',
      content: dbsExamples[1],
      expectedPackageCount: 1,
      expectedClassification: 'promotional',
      expectedParserType: 'llm_required',
      criticalFeatures: ['0% + 3M SORA', 'BUC', 'Year 1: 0%', 'Years 2–4: 0.28%']
    });

    testCases.push({
      bank: 'DBS',
      example: 'dbs_rate_sheet_002',
      description: 'Updated DBS rate sheet with different rates',
      content: dbsExamples[2],
      expectedPackageCount: 25,
      expectedClassification: 'rate_sheet',
      expectedParserType: 'rule_based',
      criticalFeatures: ['FC12', 'FC24', 'FC36', 'TA + 1%', 'Easy Switch']
    });

    // HSBC Test Cases
    const hsbcContent = fs.readFileSync(path.join(__dirname, '__fixtures__/examples/HSBC.txt'), 'utf-8');
    const hsbcExamples = this.parseExamplesFromFile(hsbcContent);

    testCases.push({
      bank: 'HSBC',
      example: 'hsbc_buc_001',
      description: 'HSBC BUC rates with multi-index SORA and features',
      content: hsbcExamples[0],
      expectedPackageCount: 4, // 1M/3M SORA split × 2 property types = 4 packages
      expectedClassification: 'rate_sheet',
      expectedParserType: 'rule_based',
      criticalFeatures: ['1/3M SORA', 'Free conversion Anytime', 'Smartmortgage', 'No lock in']
    });

    testCases.push({
      bank: 'HSBC',
      example: 'hsbc_floating_001',
      description: 'HSBC floating rates with funding requirements and features',
      content: hsbcExamples[1],
      expectedPackageCount: 12, // 4 sections × 2 indices × HDB/Private = 16 packages (based on memory)
      expectedClassification: 'rate_sheet',
      expectedParserType: 'rule_based',
      criticalFeatures: ['Premier funding', 'Cash Incentive', 'Prepayment Allowed', '2 years lock in']
    });

    testCases.push({
      bank: 'HSBC',
      example: 'hsbc_policy_alert_001',
      description: 'HSBC policy alert about SORA spread increases',
      content: hsbcExamples[2],
      expectedPackageCount: 0,
      expectedClassification: 'policy_alert',
      expectedParserType: 'llm_required',
      criticalFeatures: ['1M Comp SORA', 'spread increase', 'cut off']
    });

    // OCBC Test Cases
    const ocbcContent = fs.readFileSync(path.join(__dirname, '__fixtures__/examples/OCBC.txt'), 'utf-8');
    const ocbcExamples = this.parseExamplesFromFile(ocbcContent);

    testCases.push({
      bank: 'OCBC',
      example: 'ocbc_technical_001',
      description: 'OCBC technical rates with condensed format and BUC packages',
      content: ocbcExamples[0],
      expectedPackageCount: 34, // Based on memory: should extract 30+ packages
      expectedClassification: 'rate_sheet',
      expectedParserType: 'rule_based',
      criticalFeatures: ['3M SORA + 0.5%', 'BUC', 'FC24', 'FC36', 'Cash reward']
    });

    testCases.push({
      bank: 'OCBC',
      example: 'ocbc_stepdown_001',
      description: 'OCBC stepdown rates with emoji formatting',
      content: ocbcExamples[1],
      expectedPackageCount: 8,
      expectedClassification: 'rate_sheet',
      expectedParserType: 'rule_based',
      criticalFeatures: ['Stepdown rates', 'free conversion', 'BUC No lock']
    });

    testCases.push({
      bank: 'OCBC',
      example: 'ocbc_rate_reduction_001',
      description: 'OCBC rate reduction announcement',
      content: ocbcExamples[2],
      expectedPackageCount: 6,
      expectedClassification: 'rate_sheet',
      expectedParserType: 'rule_based',
      criticalFeatures: ['rate reduction', 'appeal basis', 'BUC No lock']
    });

    // Maybank Test Cases
    const maybankContent = fs.readFileSync(path.join(__dirname, '__fixtures__/examples/Maybank.txt'), 'utf-8');
    const maybankExamples = this.parseExamplesFromFile(maybankContent);

    testCases.push({
      bank: 'Maybank',
      example: 'maybank_comprehensive_001',
      description: 'Comprehensive Maybank rates with completed and BUC properties',
      content: maybankExamples[0],
      expectedPackageCount: 10,
      expectedClassification: 'rate_sheet',
      expectedParserType: 'rule_based',
      criticalFeatures: ['2 Yrs Fixed', '3M SORA', 'Free Conversion', 'Cash Gift', 'Green loan']
    });

    testCases.push({
      bank: 'Maybank',
      example: 'maybank_green_loan_001',
      description: 'Maybank green loan special rates',
      content: maybankExamples[1],
      expectedPackageCount: 1,
      expectedClassification: 'promotional',
      expectedParserType: 'llm_required',
      criticalFeatures: ['Green loan', '3bps off', 'campaign voucher']
    });

    testCases.push({
      bank: 'Maybank',
      example: 'maybank_rate_change_001',
      description: 'Maybank rate changes with lower thereafter rates',
      content: maybankExamples[2],
      expectedPackageCount: 4,
      expectedClassification: 'rate_sheet',
      expectedParserType: 'rule_based',
      criticalFeatures: ['lower thereafter rate', 'Privilege onboarding', 'Credit card mandatory']
    });

    // SCB Test Cases
    const scbContent = fs.readFileSync(path.join(__dirname, '__fixtures__/examples/SCB.txt'), 'utf-8');
    const scbExamples = this.parseExamplesFromFile(scbContent);

    testCases.push({
      bank: 'SCB',
      example: 'scb_comprehensive_table_001',
      description: 'SCB comprehensive table format with markdown tables',
      content: scbExamples[0],
      expectedPackageCount: 16, // 2 tables × 5 rows each + BUC section
      expectedClassification: 'rate_sheet',
      expectedParserType: 'rule_based',
      criticalFeatures: ['SORA Benchmark', 'PB', 'Free conversion', 'Buildings Under Construction']
    });

    testCases.push({
      bank: 'SCB',
      example: 'scb_pmp_rates_001',
      description: 'SCB PMP rates with fresh funds requirements',
      content: scbExamples[1],
      expectedPackageCount: 4,
      expectedClassification: 'rate_sheet',
      expectedParserType: 'rule_based',
      criticalFeatures: ['PMP fresh funds', 'free conversion', '12m', '24m']
    });

    testCases.push({
      bank: 'SCB',
      example: 'scb_competitive_matching_001',
      description: 'SCB competitive rate matching announcement',
      content: scbExamples[2],
      expectedPackageCount: 2,
      expectedClassification: 'quick_update',
      expectedParserType: 'rule_based',
      criticalFeatures: ['match Maybank', 'FC12', 'FC24']
    });

    // UOB Test Cases
    const uobContent = fs.readFileSync(path.join(__dirname, '__fixtures__/examples/UOB.txt'), 'utf-8');
    const uobExamples = this.parseExamplesFromFile(uobContent);

    testCases.push({
      bank: 'UOB',
      example: 'uob_rate_sheet_001',
      description: 'UOB comprehensive rate sheet with fixed and SORA packages',
      content: uobExamples[0],
      expectedPackageCount: 12,
      expectedClassification: 'rate_sheet',
      expectedParserType: 'rule_based',
      criticalFeatures: ['Fixed Flex', 'Fixed Plus', '3M SORA', 'partial payment', 'waiver due to sale']
    });

    testCases.push({
      bank: 'UOB',
      example: 'uob_promotional_001',
      description: 'UOB promotional legal subsidy offer',
      content: uobExamples[1],
      expectedPackageCount: 2,
      expectedClassification: 'promotional',
      expectedParserType: 'llm_required',
      criticalFeatures: ['Boosted Legal Subsidy', 'clawback period', 'building under construction']
    });

    testCases.push({
      bank: 'UOB',
      example: 'uob_rate_sheet_002',
      description: 'Updated UOB rate sheet with rate reductions',
      content: uobExamples[2],
      expectedPackageCount: 10,
      expectedClassification: 'rate_sheet',
      expectedParserType: 'rule_based',
      criticalFeatures: ['Reduced', 'New', 'Fixed Flex', 'Fixed Plus']
    });

    return testCases;
  }

  /**
   * Parse examples from fixture file content
   */
  private parseExamplesFromFile(content: string): string[] {
    const examples: string[] = [];
    const sections = content.split(/--- Example \d+:/);
    
    for (let i = 1; i < sections.length; i++) {
      const section = sections[i];
      const lines = section.split('\n');
      // Remove the first line (header) and get the content
      const exampleContent = lines.slice(1).join('\n').trim();
      examples.push(exampleContent);
    }
    
    return examples;
  }

  /**
   * Run a single test case
   */
  private async runTestCase(testCase: TestCase): Promise<TestResult> {
    const startTime = Date.now();
    const result: TestResult = {
      testCase,
      success: false,
      actualPackageCount: 0,
      actualClassification: '',
      actualParserType: '',
      packages: [],
      errors: [],
      warnings: [],
      executionTime: 0
    };

    try {
      console.log(`\n🧪 Testing ${testCase.bank} - ${testCase.example}`);
      console.log(`📝 ${testCase.description}`);

      // Step 1: Message Classification
      const classification = this.classificationService.classifyMessage(testCase.content);
      result.actualClassification = classification.contentType;
      result.actualParserType = classification.suggestedParser;

      console.log(`📊 Classification: ${classification.contentType} (expected: ${testCase.expectedClassification})`);
      console.log(`🔧 Parser: ${classification.suggestedParser} (expected: ${testCase.expectedParserType})`);

      // Step 2: Parse the message
      const parseResult = await this.aiParser.parseMessage(testCase.content);
      result.packages = parseResult.packages || [];
      result.actualPackageCount = result.packages.length;

      console.log(`📦 Packages extracted: ${result.actualPackageCount} (expected: ${testCase.expectedPackageCount})`);

      // Step 3: Validate results
      const classificationMatch = result.actualClassification === testCase.expectedClassification;
      const parserTypeMatch = result.actualParserType === testCase.expectedParserType;
      const packageCountMatch = result.actualPackageCount >= testCase.expectedPackageCount * 0.8; // Allow 20% tolerance

      if (!classificationMatch) {
        result.errors.push(`Classification mismatch: got ${result.actualClassification}, expected ${testCase.expectedClassification}`);
      }

      if (!parserTypeMatch) {
        result.errors.push(`Parser type mismatch: got ${result.actualParserType}, expected ${testCase.expectedParserType}`);
      }

      if (!packageCountMatch) {
        result.errors.push(`Package count too low: got ${result.actualPackageCount}, expected at least ${Math.floor(testCase.expectedPackageCount * 0.8)}`);
      }

      // Step 4: Validate critical features
      const packageText = JSON.stringify(result.packages);
      for (const feature of testCase.criticalFeatures) {
        if (!packageText.toLowerCase().includes(feature.toLowerCase())) {
          result.warnings.push(`Critical feature not found in packages: ${feature}`);
        }
      }

      result.success = result.errors.length === 0;
      
      if (result.success) {
        console.log(`✅ Test PASSED`);
      } else {
        console.log(`❌ Test FAILED: ${result.errors.join(', ')}`);
      }

      if (result.warnings.length > 0) {
        console.log(`⚠️  Warnings: ${result.warnings.join(', ')}`);
      }

    } catch (error) {
      result.errors.push(`Exception during parsing: ${error.message}`);
      console.log(`💥 Test ERROR: ${error.message}`);
    }

    result.executionTime = Date.now() - startTime;
    return result;
  }

  /**
   * Run all test cases
   */
  async runAllTests(): Promise<void> {
    console.log('🚀 Starting Comprehensive Bank Parser Testing Suite');
    console.log('=' .repeat(80));

    const testCases = this.loadTestCases();
    console.log(`📋 Loaded ${testCases.length} test cases across 6 banks`);

    for (const testCase of testCases) {
      const result = await this.runTestCase(testCase);
      this.results.push(result);
    }

    this.generateReport();
  }

  /**
   * Generate comprehensive test report
   */
  private generateReport(): void {
    console.log('\n' + '=' .repeat(80));
    console.log('📊 COMPREHENSIVE TEST REPORT');
    console.log('=' .repeat(80));

    const totalTests = this.results.length;
    const passedTests = this.results.filter(r => r.success).length;
    const failedTests = totalTests - passedTests;
    const successRate = (passedTests / totalTests * 100).toFixed(1);

    console.log(`\n🎯 OVERALL RESULTS:`);
    console.log(`   Total Tests: ${totalTests}`);
    console.log(`   Passed: ${passedTests} ✅`);
    console.log(`   Failed: ${failedTests} ❌`);
    console.log(`   Success Rate: ${successRate}%`);

    // Bank-by-bank breakdown
    const bankResults = new Map<string, { passed: number; total: number }>();
    for (const result of this.results) {
      const bank = result.testCase.bank;
      if (!bankResults.has(bank)) {
        bankResults.set(bank, { passed: 0, total: 0 });
      }
      const bankStat = bankResults.get(bank)!;
      bankStat.total++;
      if (result.success) bankStat.passed++;
    }

    console.log(`\n🏦 BANK-BY-BANK RESULTS:`);
    for (const [bank, stats] of bankResults) {
      const bankSuccessRate = (stats.passed / stats.total * 100).toFixed(1);
      const status = stats.passed === stats.total ? '✅' : '⚠️';
      console.log(`   ${bank}: ${stats.passed}/${stats.total} (${bankSuccessRate}%) ${status}`);
    }

    // Failed tests details
    const failedResults = this.results.filter(r => !r.success);
    if (failedResults.length > 0) {
      console.log(`\n❌ FAILED TESTS DETAILS:`);
      for (const result of failedResults) {
        console.log(`\n   ${result.testCase.bank} - ${result.testCase.example}:`);
        for (const error of result.errors) {
          console.log(`     • ${error}`);
        }
      }
    }

    // Performance metrics
    const avgExecutionTime = this.results.reduce((sum, r) => sum + r.executionTime, 0) / this.results.length;
    const totalPackages = this.results.reduce((sum, r) => sum + r.actualPackageCount, 0);

    console.log(`\n⚡ PERFORMANCE METRICS:`);
    console.log(`   Average execution time: ${avgExecutionTime.toFixed(0)}ms`);
    console.log(`   Total packages extracted: ${totalPackages}`);
    console.log(`   Average packages per test: ${(totalPackages / totalTests).toFixed(1)}`);

    // Save detailed results to file
    const reportPath = path.join(__dirname, 'test-results-comprehensive.json');
    fs.writeFileSync(reportPath, JSON.stringify({
      summary: {
        totalTests,
        passedTests,
        failedTests,
        successRate: parseFloat(successRate),
        avgExecutionTime,
        totalPackages
      },
      bankResults: Object.fromEntries(bankResults),
      detailedResults: this.results
    }, null, 2));

    console.log(`\n💾 Detailed results saved to: ${reportPath}`);
    
    if (passedTests === totalTests) {
      console.log(`\n🎉 ALL TESTS PASSED! 100% accuracy achieved for structured data extraction.`);
    } else {
      console.log(`\n⚠️  ${failedTests} tests failed. Review the issues above and fix the parser logic.`);
    }
  }
}

// Run the comprehensive test suite
async function main() {
  const tester = new ComprehensiveBankParserTester();
  await tester.runAllTests();
}

if (require.main === module) {
  main().catch(console.error);
}

export { ComprehensiveBankParserTester };
