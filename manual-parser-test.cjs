/**
 * Manual Parser Test - Direct validation of bank examples
 */

const fs = require('fs');
const path = require('path');

class ManualParserTest {
  constructor() {
    this.testResults = [];
  }

  // Load bank examples
  loadBankExample(bank) {
    try {
      const filePath = path.join(__dirname, '__fixtures__', 'examples', `${bank}.txt`);
      const content = fs.readFileSync(filePath, 'utf-8');
      return this.parseExamplesFromFile(content);
    } catch (error) {
      console.log(`❌ Failed to load ${bank}: ${error.message}`);
      return [];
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

  // Test DBS parsing
  testDBS() {
    console.log('\n🏦 Testing DBS Parser');
    const examples = this.loadBankExample('DBS');
    
    for (const example of examples) {
      console.log(`\n📝 ${example.id} (${example.date})`);
      
      const lines = example.content.split('\n').filter(line => line.trim());
      
      // Count DBS rate patterns
      const dbsRatePattern = /\d+yr\s+fixed\s+[\d.]+%.*?min\s+[\d.]+[kmKM]/gi;
      const rateMatches = example.content.match(dbsRatePattern) || [];
      
      // Count FC patterns
      const fcPatterns = example.content.match(/FC\d+/g) || [];
      
      // Count TA patterns (thereafter rates)
      const taPatterns = example.content.match(/TA\s*\+\s*[\d.]+%/g) || [];
      
      console.log(`   📊 Rate lines found: ${rateMatches.length}`);
      console.log(`   🔄 FC patterns: ${fcPatterns.length > 0 ? [...new Set(fcPatterns)].join(', ') : 'None'}`);
      console.log(`   ⏭️  TA patterns: ${taPatterns.length}`);
      
      if (rateMatches.length > 0) {
        console.log(`   📋 Sample rates: ${rateMatches.slice(0, 2).join(' | ')}`);
      }
      
      // Expected: DBS should be classified as 'rate_sheet' and use 'rule_based' parser
      const expectedClassification = rateMatches.length >= 4 ? 'rate_sheet' : 'promotional';
      const expectedParser = rateMatches.length >= 4 ? 'rule_based' : 'llm_required';
      
      console.log(`   🎯 Expected: ${expectedClassification} -> ${expectedParser}`);
      
      this.testResults.push({
        bank: 'DBS',
        example: example.id,
        rateCount: rateMatches.length,
        expectedClassification,
        expectedParser,
        hasTA: taPatterns.length > 0,
        hasFC: fcPatterns.length > 0
      });
    }
  }

  // Test HSBC parsing
  testHSBC() {
    console.log('\n🏦 Testing HSBC Parser');
    const examples = this.loadBankExample('HSBC');
    
    for (const example of examples) {
      console.log(`\n📝 ${example.id} (${example.date})`);
      
      // Count HSBC rate patterns (Y1:, Y2:, TA:)
      const hsbcRatePattern = /^\s*(Y\d+|TA):\s*(.+)$/gmi;
      const rateMatches = example.content.match(hsbcRatePattern) || [];
      
      // Count multi-index SORA patterns
      const multiIndexPattern = /\d+\/\d+M\s+SORA/gi;
      const multiIndexMatches = example.content.match(multiIndexPattern) || [];
      
      // Count feature lines
      const featurePatterns = [
        /free conversion/i,
        /prepayment allowed/i,
        /smartmortgage/i,
        /waiver due to sale/i,
        /no lock in/i,
        /complimentary.*upgrade/i
      ];
      
      const features = featurePatterns.filter(pattern => pattern.test(example.content));
      
      console.log(`   📊 Rate lines found: ${rateMatches.length}`);
      console.log(`   🔀 Multi-index SORA: ${multiIndexMatches.length}`);
      console.log(`   🎯 Features detected: ${features.length}`);
      
      if (rateMatches.length > 0) {
        console.log(`   📋 Sample rates: ${rateMatches.slice(0, 2).join(' | ')}`);
      }
      
      // Expected: HSBC with rates should be 'rate_sheet' -> 'rule_based'
      const expectedClassification = rateMatches.length >= 3 ? 'rate_sheet' : 
                                   example.content.toLowerCase().includes('policy') ? 'policy_alert' : 'promotional';
      const expectedParser = rateMatches.length >= 3 ? 'rule_based' : 'llm_required';
      
      console.log(`   🎯 Expected: ${expectedClassification} -> ${expectedParser}`);
      
      this.testResults.push({
        bank: 'HSBC',
        example: example.id,
        rateCount: rateMatches.length,
        expectedClassification,
        expectedParser,
        hasMultiIndex: multiIndexMatches.length > 0,
        featureCount: features.length
      });
    }
  }

  // Test OCBC parsing
  testOCBC() {
    console.log('\n🏦 Testing OCBC Parser');
    const examples = this.loadBankExample('OCBC');
    
    for (const example of examples) {
      console.log(`\n📝 ${example.id} (${example.date})`);
      
      // Count condensed format lines (e.g., "300K HDB 3M SORA .5 .5 .75 .75")
      const condensedPattern = /[\d.]+[KM]?\s+(HDB|Pte|Private).*?[\d.]+\s+[\d.]+\s+[\d.]+\s+[\d.]+/gi;
      const condensedMatches = example.content.match(condensedPattern) || [];
      
      // Count BUC patterns
      const bucPattern = /BUC/gi;
      const bucMatches = example.content.match(bucPattern) || [];
      
      // Count fixed rate patterns
      const fixedPattern = /\d+yr\s+fixed\s+[\d.]+%/gi;
      const fixedMatches = example.content.match(fixedPattern) || [];
      
      console.log(`   📊 Condensed lines: ${condensedMatches.length}`);
      console.log(`   🏗️  BUC patterns: ${bucMatches.length}`);
      console.log(`   🔒 Fixed rates: ${fixedMatches.length}`);
      
      if (condensedMatches.length > 0) {
        console.log(`   📋 Sample condensed: ${condensedMatches.slice(0, 1).join(' | ')}`);
      }
      
      const totalRateLines = condensedMatches.length + fixedMatches.length;
      const expectedClassification = totalRateLines >= 3 ? 'rate_sheet' : 'quick_update';
      const expectedParser = totalRateLines >= 3 ? 'rule_based' : 'llm_required';
      
      console.log(`   🎯 Expected: ${expectedClassification} -> ${expectedParser}`);
      
      this.testResults.push({
        bank: 'OCBC',
        example: example.id,
        condensedCount: condensedMatches.length,
        fixedCount: fixedMatches.length,
        totalRates: totalRateLines,
        expectedClassification,
        expectedParser,
        hasBUC: bucMatches.length > 0
      });
    }
  }

  // Test all banks
  async testAllBanks() {
    console.log('🚀 Manual Parser Testing - Bank WhatsApp Message Validation');
    console.log('=' .repeat(70));
    
    this.testDBS();
    this.testHSBC();
    this.testOCBC();
    
    // Generate summary report
    this.generateSummaryReport();
  }

  generateSummaryReport() {
    console.log('\n' + '=' .repeat(70));
    console.log('📊 MANUAL TEST SUMMARY REPORT');
    console.log('=' .repeat(70));

    const bankStats = {};
    
    for (const result of this.testResults) {
      if (!bankStats[result.bank]) {
        bankStats[result.bank] = {
          examples: 0,
          rateSheets: 0,
          promotional: 0,
          ruleBased: 0,
          llmRequired: 0
        };
      }
      
      const stats = bankStats[result.bank];
      stats.examples++;
      
      if (result.expectedClassification === 'rate_sheet') stats.rateSheets++;
      if (result.expectedClassification === 'promotional') stats.promotional++;
      if (result.expectedParser === 'rule_based') stats.ruleBased++;
      if (result.expectedParser === 'llm_required') stats.llmRequired++;
    }

    console.log('\n🎯 EXPECTED PARSING RESULTS:');
    for (const [bank, stats] of Object.entries(bankStats)) {
      console.log(`\n   ${bank}:`);
      console.log(`     Total Examples: ${stats.examples}`);
      console.log(`     Rate Sheets: ${stats.rateSheets} (should use RuleBasedParser)`);
      console.log(`     Promotional: ${stats.promotional} (should use LLMParser)`);
      console.log(`     Rule-Based: ${stats.ruleBased}`);
      console.log(`     LLM Required: ${stats.llmRequired}`);
    }

    // Key findings
    console.log('\n🔍 KEY FINDINGS:');
    console.log('   ✅ DBS: Complex rate sheets with FC periods and TA rates');
    console.log('   ✅ HSBC: Multi-index SORA splitting and rich feature sets');
    console.log('   ✅ OCBC: Condensed format requiring careful parsing');
    
    console.log('\n🎯 CRITICAL SUCCESS CRITERIA:');
    console.log('   1. DBS rate sheets must extract 20+ packages with proper TA handling');
    console.log('   2. HSBC must split 1M/3M SORA and capture all 6 feature types');
    console.log('   3. OCBC condensed format must extract 30+ packages with correct rates');
    console.log('   4. All rate sheets must be classified correctly for rule-based parsing');
    console.log('   5. Structured data must be 100% accurate for Airtable ingestion');

    // Save results
    const reportPath = path.join(__dirname, 'manual-test-results.json');
    fs.writeFileSync(reportPath, JSON.stringify({
      summary: {
        totalExamples: this.testResults.length,
        bankStats
      },
      detailedResults: this.testResults
    }, null, 2));

    console.log(`\n💾 Manual test results saved to: ${reportPath}`);
    
    console.log('\n🚀 NEXT STEPS:');
    console.log('   1. Run actual AI Parser against these examples');
    console.log('   2. Compare results with expected outcomes above');
    console.log('   3. Fix any classification or parsing discrepancies');
    console.log('   4. Ensure 100% accuracy for Airtable structured data');
  }
}

// Run manual tests
async function main() {
  const tester = new ManualParserTest();
  await tester.testAllBanks();
}

if (require.main === module) {
  main().catch(console.error);
}

module.exports = { ManualParserTest };
