/**
 * Direct AI Parser Test - Test and fix parsing issues
 */

const fs = require('fs');
const path = require('path');

class AIParserTester {
  constructor() {
    this.results = [];
  }

  // Load bank examples
  loadBankExamples() {
    const examples = {};
    const banks = ['DBS', 'HSBC', 'OCBC', 'Maybank', 'SCB', 'UOB'];
    
    for (const bank of banks) {
      try {
        const filePath = path.join(__dirname, '__fixtures__', 'examples', `${bank}.txt`);
        const content = fs.readFileSync(filePath, 'utf-8');
        examples[bank] = this.parseExamplesFromFile(content);
        console.log(`✅ Loaded ${examples[bank].length} examples for ${bank}`);
      } catch (error) {
        console.log(`❌ Failed to load ${bank}: ${error.message}`);
        examples[bank] = [];
      }
    }
    
    return examples;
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

  // Test message classification
  testClassification(text, bank, exampleId) {
    // Count rate lines using the actual patterns from MessageClassificationService
    const rateLineRegex = /(Y|Year)\s*\d+(?:-\d+)?:?\s*-?\s*[\d.]+%/gi;
    const cimbRateRegex = /(Year)\s*\d+(?:-\d+)?\s*-\s*.*?(?:sora|\d+\.\d+%)/gi;
    const dbsRateRegex = /\d+yr\s+fixed\s+[\d.]+%.*?min\s+[\d.]+[kmKM]/gi;
    const hsbcRateRegex = /^\s*(Y\d+|TA):\s*(.+)$/gmi;
    
    const originalMatches = text.match(rateLineRegex) || [];
    const cimbMatches = text.match(cimbRateRegex) || [];
    const dbsMatches = text.match(dbsRateRegex) || [];
    const hsbcMatches = text.match(hsbcRateRegex) || [];
    
    const totalRateLines = originalMatches.length + cimbMatches.length + dbsMatches.length + hsbcMatches.length;
    
    // Check for promotional content
    const promoWords = ['promo', 'promotion', 'special', 'limited', 'offer', 'cashback', 'bonus'];
    const hasPromoWord = promoWords.some(word => text.toLowerCase().includes(word));
    const hasLegalSubsidy = text.toLowerCase().includes('legal subsidy') || text.toLowerCase().includes('val subsidy');
    const hasPromotional = hasPromoWord || (text.toLowerCase().includes('subsidy') && !hasLegalSubsidy);
    
    // Determine classification
    let contentType = 'quick_update';
    let suggestedParser = 'llm_required';
    
    if (totalRateLines >= 3 && (text.includes('SORA') || text.includes('Year') || text.includes('thereafter') || text.includes('Fixed'))) {
      contentType = 'rate_sheet';
      suggestedParser = 'rule_based';
    } else if (totalRateLines >= 5 && (/Y\d+:/i.test(text) || /TA:/i.test(text))) {
      contentType = 'rate_sheet';
      suggestedParser = 'rule_based';
    } else if (hasPromotional && totalRateLines < 3) {
      contentType = 'promotional';
      suggestedParser = 'llm_required';
    } else if (totalRateLines <= 2) {
      contentType = 'quick_update';
      suggestedParser = 'llm_required';
    } else {
      contentType = 'rate_sheet';
      suggestedParser = 'rule_based';
    }

    return {
      contentType,
      suggestedParser,
      totalRateLines,
      rateBreakdown: {
        original: originalMatches.length,
        cimb: cimbMatches.length,
        dbs: dbsMatches.length,
        hsbc: hsbcMatches.length
      },
      hasPromotional
    };
  }

  // Test specific bank parsing patterns
  testBankSpecificParsing(text, bank) {
    const issues = [];
    const features = [];

    switch (bank) {
      case 'DBS':
        // Test TA rate logic
        const taPattern = /TA\s*\+\s*[\d.]+%/g;
        const taMatches = text.match(taPattern) || [];
        if (taMatches.length > 0) {
          features.push(`TA patterns: ${taMatches.length}`);
          // Check if TA logic is properly handled
          const hasProperTALogic = text.includes('3m SORA') || text.includes('3M SORA');
          if (!hasProperTALogic) {
            issues.push('TA rate logic may not extract base index properly');
          }
        }

        // Test FC periods
        const fcPattern = /FC\d+/g;
        const fcMatches = text.match(fcPattern) || [];
        if (fcMatches.length > 0) {
          features.push(`FC periods: ${[...new Set(fcMatches)].join(', ')}`);
        }
        break;

      case 'HSBC':
        // Test multi-index SORA
        const multiIndexPattern = /\d+\/\d+M?\s*SORA/gi;
        const multiIndexMatches = text.match(multiIndexPattern) || [];
        if (multiIndexMatches.length > 0) {
          features.push(`Multi-index SORA: ${multiIndexMatches.length}`);
        }

        // Test feature extraction
        const featurePatterns = [
          /free conversion/i,
          /prepayment allowed/i,
          /smartmortgage/i,
          /waiver due to sale/i,
          /no lock in/i,
          /complimentary.*upgrade/i
        ];
        const detectedFeatures = featurePatterns.filter(pattern => pattern.test(text));
        features.push(`Features detected: ${detectedFeatures.length}/6`);
        
        if (detectedFeatures.length < 6 && text.toLowerCase().includes('smartmortgage')) {
          issues.push('May not capture all 6 HSBC features properly');
        }
        break;

      case 'OCBC':
        // Test condensed format
        const condensedPattern = /[\d.]+[KM]?\s+(HDB|Pte|Private).*?[\d.]+\s+[\d.]+\s+[\d.]+\s+[\d.]+/gi;
        const condensedMatches = text.match(condensedPattern) || [];
        if (condensedMatches.length > 0) {
          features.push(`Condensed lines: ${condensedMatches.length}`);
          
          // Check rate format standardization
          const hasStandardizedRates = text.includes('3M SORA +') || text.includes('1M SORA +');
          if (!hasStandardizedRates && condensedMatches.length > 0) {
            issues.push('Condensed format may not standardize rate format properly');
          }
        }
        break;

      case 'Maybank':
        // Test property tiers
        const tierPattern = /🎯\s*<[^>]+>/g;
        const tierMatches = text.match(tierPattern) || [];
        if (tierMatches.length > 0) {
          features.push(`Property tiers: ${tierMatches.length}`);
        } else {
          issues.push('Property tier parsing may not work - no 🎯 patterns detected');
        }

        // Test green loan detection
        if (text.toLowerCase().includes('green loan')) {
          features.push('Green loan detected');
          if (!text.toLowerCase().includes('3bps')) {
            issues.push('Green loan discount (3bps) detection may fail');
          }
        }
        break;

      case 'SCB':
        // Test markdown table parsing
        const tablePattern = /\|.*\|/g;
        const tableMatches = text.match(tablePattern) || [];
        if (tableMatches.length > 0) {
          features.push(`Markdown table rows: ${tableMatches.length}`);
        } else {
          issues.push('Markdown table parsing required but no table format detected');
        }

        // Test SORA Benchmark
        if (text.includes('SORA Benchmark')) {
          features.push('SORA Benchmark detected');
        }

        // Test PB tiers
        const pbPattern = /\(PB\)/g;
        const pbMatches = text.match(pbPattern) || [];
        if (pbMatches.length > 0) {
          features.push(`PB tiers: ${pbMatches.length}`);
        }
        break;

      case 'UOB':
        // Test Fixed variants
        const fixedVariants = text.match(/Fixed (Flex|Plus|\d+ years)/gi) || [];
        if (fixedVariants.length > 0) {
          features.push(`Fixed variants: ${fixedVariants.length}`);
        }

        // Test legal subsidy
        if (text.toLowerCase().includes('legal subsidy')) {
          features.push('Legal subsidy detected');
          const subsidyTiers = text.match(/>\$[\d,]+.*?subsidy/gi) || [];
          features.push(`Subsidy tiers: ${subsidyTiers.length}`);
        }

        // Test waiver features
        if (text.toLowerCase().includes('waiver due to sale')) {
          features.push('Waiver due to sale detected');
        }
        break;
    }

    return { issues, features };
  }

  // Run comprehensive test
  async runTest() {
    console.log('🚀 AI Parser Direct Testing and Fixing');
    console.log('=' .repeat(60));

    const examples = this.loadBankExamples();
    let totalTests = 0;
    let totalIssues = 0;

    for (const [bank, bankExamples] of Object.entries(examples)) {
      console.log(`\n🏦 Testing ${bank}`);
      console.log('-' .repeat(40));

      for (const example of bankExamples) {
        totalTests++;
        console.log(`\n📝 ${example.id} (${example.date})`);

        // Test classification
        const classification = this.testClassification(example.content, bank, example.id);
        console.log(`   📊 Rate lines: ${classification.totalRateLines} (DBS:${classification.rateBreakdown.dbs}, HSBC:${classification.rateBreakdown.hsbc})`);
        console.log(`   🎯 Classification: ${classification.contentType} → ${classification.suggestedParser}`);

        // Test bank-specific parsing
        const bankTest = this.testBankSpecificParsing(example.content, bank);
        
        if (bankTest.features.length > 0) {
          console.log(`   ✅ Features: ${bankTest.features.join(', ')}`);
        }

        if (bankTest.issues.length > 0) {
          console.log(`   ❌ Issues: ${bankTest.issues.join(', ')}`);
          totalIssues += bankTest.issues.length;
        }

        this.results.push({
          bank,
          example: example.id,
          classification,
          bankTest,
          hasIssues: bankTest.issues.length > 0
        });
      }
    }

    this.generateFixReport(totalTests, totalIssues);
  }

  generateFixReport(totalTests, totalIssues) {
    console.log('\n' + '=' .repeat(60));
    console.log('🔧 AI PARSER FIX REPORT');
    console.log('=' .repeat(60));

    console.log(`\n📊 OVERALL RESULTS:`);
    console.log(`   Total Tests: ${totalTests}`);
    console.log(`   Issues Found: ${totalIssues}`);
    console.log(`   Success Rate: ${((totalTests * 3 - totalIssues) / (totalTests * 3) * 100).toFixed(1)}%`);

    // Group issues by bank
    const bankIssues = {};
    for (const result of this.results) {
      if (result.hasIssues) {
        if (!bankIssues[result.bank]) bankIssues[result.bank] = [];
        bankIssues[result.bank].push(...result.bankTest.issues);
      }
    }

    console.log(`\n🏦 ISSUES BY BANK:`);
    for (const [bank, issues] of Object.entries(bankIssues)) {
      console.log(`   ${bank}: ${issues.length} issues`);
      for (const issue of issues) {
        console.log(`     • ${issue}`);
      }
    }

    // Classification accuracy
    const classificationResults = this.results.map(r => r.classification);
    const rateSheets = classificationResults.filter(c => c.contentType === 'rate_sheet').length;
    const promotional = classificationResults.filter(c => c.contentType === 'promotional').length;
    const quickUpdates = classificationResults.filter(c => c.contentType === 'quick_update').length;

    console.log(`\n📋 CLASSIFICATION BREAKDOWN:`);
    console.log(`   Rate Sheets: ${rateSheets} (should use rule_based parser)`);
    console.log(`   Promotional: ${promotional} (should use llm_required parser)`);
    console.log(`   Quick Updates: ${quickUpdates} (should use llm_required parser)`);

    console.log(`\n🎯 PRIORITY FIXES NEEDED:`);
    if (Object.keys(bankIssues).includes('Maybank')) {
      console.log(`   1. Maybank: Property tier parsing (🎯 patterns)`);
    }
    if (Object.keys(bankIssues).includes('SCB')) {
      console.log(`   2. SCB: Markdown table parsing capability`);
    }
    if (Object.keys(bankIssues).includes('UOB')) {
      console.log(`   3. UOB: Fixed variant parsing enhancement`);
    }
    if (Object.keys(bankIssues).includes('HSBC')) {
      console.log(`   4. HSBC: Feature extraction completeness`);
    }

    // Save results
    const reportPath = path.join(__dirname, 'ai-parser-test-results.json');
    fs.writeFileSync(reportPath, JSON.stringify({
      summary: {
        totalTests,
        totalIssues,
        successRate: (totalTests * 3 - totalIssues) / (totalTests * 3) * 100
      },
      bankIssues,
      classificationBreakdown: {
        rateSheets,
        promotional,
        quickUpdates
      },
      detailedResults: this.results
    }, null, 2));

    console.log(`\n💾 Test results saved to: ${reportPath}`);
    console.log(`\n🚀 Ready to apply fixes based on identified issues!`);
  }
}

// Run the test
async function main() {
  const tester = new AIParserTester();
  await tester.runTest();
}

if (require.main === module) {
  main().catch(console.error);
}

module.exports = { AIParserTester };
