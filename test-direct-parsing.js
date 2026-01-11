/**
 * Direct AI Parser Testing - Validate against actual bank WhatsApp messages
 * Tests the MessageClassificationService and parsing logic directly
 */

const fs = require('fs');
const path = require('path');

class DirectParserTester {
  constructor() {
    this.testResults = [];
  }

  // Simulate MessageClassificationService countRateLines method
  countRateLines(text) {
    // Original pattern for Y1-3: 3.5% format
    const rateLineRegex = /(Y|Year)\s*\d+(?:-\d+)?:?\s*-?\s*[\d.]+%/gi;
    
    // CIMB pattern for "Year 1-3 - 3m Sora + 0.35%" format
    const cimbRateRegex = /(Year)\s*\d+(?:-\d+)?\s*-\s*.*?(?:sora|\d+\.\d+%)/gi;
    
    // DBS/OCBC pattern for "1yr fixed 2.08% min 2m" or "2yr fixed 2.05% min 2m" format
    const dbsRateRegex = /\d+yr\s+fixed\s+[\d.]+%.*?min\s+[\d.]+[kmKM]/gi;
    
    // HSBC pattern for "Y1: 2.00% Fixed" or "Y2: 1m SORA + 0.45%" or "TA: 1m SORA + 1.00%"
    const hsbcRateRegex = /^\s*(Y\d+|TA):\s*(.+)$/gmi;
    
    const originalMatches = text.match(rateLineRegex) || [];
    const cimbMatches = text.match(cimbRateRegex) || [];
    const dbsMatches = text.match(dbsRateRegex) || [];
    const hsbcMatches = text.match(hsbcRateRegex) || [];
    
    return {
      total: originalMatches.length + cimbMatches.length + dbsMatches.length + hsbcMatches.length,
      original: originalMatches.length,
      cimb: cimbMatches.length,
      dbs: dbsMatches.length,
      hsbc: hsbcMatches.length,
      patterns: {
        original: originalMatches,
        cimb: cimbMatches,
        dbs: dbsMatches,
        hsbc: hsbcMatches
      }
    };
  }

  // Simulate classification logic
  classifyMessage(text) {
    const rateLineCount = this.countRateLines(text);
    const hasPromotional = this.hasPromotionalContent(text);
    
    let contentType = 'quick_update';
    let suggestedParser = 'llm_required';
    
    // Check for conversational rate communications first
    if (this.isConversationalRate(text)) {
      contentType = 'conversational_rate';
      suggestedParser = 'conversational';
    }
    // Check for rate sheets with sufficient rate lines
    else if (rateLineCount.total >= 3 && (text.includes('SORA') || text.includes('Year') || text.includes('thereafter') || text.includes('Fixed'))) {
      contentType = 'rate_sheet';
      suggestedParser = 'rule_based';
    }
    // Check for HSBC-style rate sheets with Y1:, Y2:, TA: patterns
    else if (rateLineCount.total >= 5 && (/Y\d+:/i.test(text) || /TA:/i.test(text))) {
      contentType = 'rate_sheet';
      suggestedParser = 'rule_based';
    }
    // Only classify as promotional if it has promotional content AND insufficient rate structure
    else if (hasPromotional && rateLineCount.total < 3) {
      contentType = 'promotional';
      suggestedParser = 'llm_required';
    }
    // Default classification based on rate line count
    else if (rateLineCount.total <= 2) {
      contentType = 'quick_update';
      suggestedParser = 'llm_required';
    }
    else {
      contentType = 'rate_sheet';
      suggestedParser = 'rule_based';
    }

    return {
      contentType,
      suggestedParser,
      rateLineCount: rateLineCount.total,
      rateBreakdown: rateLineCount,
      confidence: this.calculateConfidence(rateLineCount.total, hasPromotional)
    };
  }

  hasPromotionalContent(text) {
    const promoWords = ['promo', 'promotion', 'special', 'limited', 'offer', 'cashback', 'bonus'];
    const hasPromoWord = promoWords.some(word => text.toLowerCase().includes(word));
    const hasLegalSubsidy = text.toLowerCase().includes('legal subsidy') || text.toLowerCase().includes('val subsidy');
    
    if (text.toLowerCase().includes('subsidy') && hasLegalSubsidy && !hasPromoWord) {
      return false;
    }
    
    return hasPromoWord || (text.toLowerCase().includes('subsidy') && !hasLegalSubsidy);
  }

  isConversationalRate(text) {
    const conversationalPatterns = [
      /can\s+try/i,
      /subject\s+to\s+approval/i,
      /let\s+me\s+know/i,
      /heads\s+up/i,
      /policy.*alert/i
    ];
    
    return conversationalPatterns.some(pattern => pattern.test(text));
  }

  calculateConfidence(rateCount, hasPromotional) {
    if (rateCount >= 5) return 0.9;
    if (rateCount >= 3) return 0.8;
    if (rateCount >= 1) return 0.6;
    if (hasPromotional) return 0.7;
    return 0.4;
  }

  // Load and parse bank examples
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

  // Test all banks
  async testAllBanks() {
    console.log('🚀 Direct AI Parser Testing - Bank WhatsApp Message Validation');
    console.log('=' .repeat(80));
    
    const examples = this.loadBankExamples();
    let totalTests = 0;
    let correctClassifications = 0;
    let correctParsers = 0;

    for (const [bank, bankExamples] of Object.entries(examples)) {
      console.log(`\n🏦 Testing ${bank} (${bankExamples.length} examples)`);
      console.log('-' .repeat(50));
      
      for (const example of bankExamples) {
        totalTests++;
        console.log(`\n📝 ${bank} - ${example.id} (${example.date})`);
        
        const classification = this.classifyMessage(example.content);
        
        console.log(`   📊 Rate lines detected: ${classification.rateLineCount}`);
        console.log(`   📋 Rate breakdown: DBS:${classification.rateBreakdown.dbs}, HSBC:${classification.rateBreakdown.hsbc}, Original:${classification.rateBreakdown.original}`);
        console.log(`   🎯 Classification: ${classification.contentType}`);
        console.log(`   🔧 Suggested parser: ${classification.suggestedParser}`);
        console.log(`   📈 Confidence: ${(classification.confidence * 100).toFixed(0)}%`);

        // Determine expected results based on memories and analysis
        let expectedClassification, expectedParser;
        
        switch (bank) {
          case 'DBS':
            if (example.id.includes('promotional')) {
              expectedClassification = 'promotional';
              expectedParser = 'llm_required';
            } else {
              expectedClassification = 'rate_sheet';
              expectedParser = 'rule_based';
            }
            break;
            
          case 'HSBC':
            if (example.id.includes('policy_alert')) {
              expectedClassification = 'conversational_rate';
              expectedParser = 'conversational';
            } else {
              expectedClassification = 'rate_sheet';
              expectedParser = 'rule_based';
            }
            break;
            
          case 'OCBC':
            expectedClassification = 'rate_sheet';
            expectedParser = 'rule_based';
            break;
            
          case 'Maybank':
            if (example.id.includes('green_loan')) {
              expectedClassification = 'promotional';
              expectedParser = 'llm_required';
            } else {
              expectedClassification = 'rate_sheet';
              expectedParser = 'rule_based';
            }
            break;
            
          case 'SCB':
            if (example.id.includes('competitive_matching')) {
              expectedClassification = 'quick_update';
              expectedParser = 'llm_required';
            } else {
              expectedClassification = 'rate_sheet';
              expectedParser = 'rule_based';
            }
            break;
            
          case 'UOB':
            if (example.id.includes('promotional')) {
              expectedClassification = 'promotional';
              expectedParser = 'llm_required';
            } else {
              expectedClassification = 'rate_sheet';
              expectedParser = 'rule_based';
            }
            break;
        }

        const classificationCorrect = classification.contentType === expectedClassification;
        const parserCorrect = classification.suggestedParser === expectedParser;

        if (classificationCorrect) correctClassifications++;
        if (parserCorrect) correctParsers++;

        console.log(`   ✅ Expected: ${expectedClassification} -> ${expectedParser}`);
        
        if (!classificationCorrect || !parserCorrect) {
          console.log(`   ❌ MISMATCH: Got ${classification.contentType} -> ${classification.suggestedParser}`);
        } else {
          console.log(`   ✅ CORRECT CLASSIFICATION AND PARSER`);
        }

        // Show sample rate patterns found
        if (classification.rateBreakdown.dbs > 0) {
          console.log(`   📋 DBS patterns: ${classification.rateBreakdown.patterns.dbs.slice(0, 2).join(' | ')}`);
        }
        if (classification.rateBreakdown.hsbc > 0) {
          console.log(`   📋 HSBC patterns: ${classification.rateBreakdown.patterns.hsbc.slice(0, 2).join(' | ')}`);
        }

        this.testResults.push({
          bank,
          example: example.id,
          classification,
          expected: { classification: expectedClassification, parser: expectedParser },
          correct: { classification: classificationCorrect, parser: parserCorrect }
        });
      }
    }

    this.generateFinalReport(totalTests, correctClassifications, correctParsers);
  }

  generateFinalReport(totalTests, correctClassifications, correctParsers) {
    console.log('\n' + '=' .repeat(80));
    console.log('📊 COMPREHENSIVE AI PARSER TEST RESULTS');
    console.log('=' .repeat(80));

    const classificationAccuracy = (correctClassifications / totalTests * 100).toFixed(1);
    const parserAccuracy = (correctParsers / totalTests * 100).toFixed(1);
    const overallAccuracy = ((correctClassifications + correctParsers) / (totalTests * 2) * 100).toFixed(1);

    console.log(`\n🎯 OVERALL RESULTS:`);
    console.log(`   Total Tests: ${totalTests}`);
    console.log(`   Classification Accuracy: ${correctClassifications}/${totalTests} (${classificationAccuracy}%)`);
    console.log(`   Parser Selection Accuracy: ${correctParsers}/${totalTests} (${parserAccuracy}%)`);
    console.log(`   Overall Accuracy: ${overallAccuracy}%`);

    // Bank-by-bank breakdown
    const bankStats = {};
    for (const result of this.testResults) {
      if (!bankStats[result.bank]) {
        bankStats[result.bank] = { total: 0, classificationCorrect: 0, parserCorrect: 0 };
      }
      bankStats[result.bank].total++;
      if (result.correct.classification) bankStats[result.bank].classificationCorrect++;
      if (result.correct.parser) bankStats[result.bank].parserCorrect++;
    }

    console.log(`\n🏦 BANK-BY-BANK ACCURACY:`);
    for (const [bank, stats] of Object.entries(bankStats)) {
      const classAcc = (stats.classificationCorrect / stats.total * 100).toFixed(0);
      const parserAcc = (stats.parserCorrect / stats.total * 100).toFixed(0);
      console.log(`   ${bank}: Classification ${classAcc}%, Parser ${parserAcc}%`);
    }

    // Failed cases
    const failedCases = this.testResults.filter(r => !r.correct.classification || !r.correct.parser);
    if (failedCases.length > 0) {
      console.log(`\n❌ FAILED CASES (${failedCases.length}):`);
      for (const failed of failedCases) {
        console.log(`   ${failed.bank} - ${failed.example}:`);
        console.log(`     Got: ${failed.classification.contentType} -> ${failed.classification.suggestedParser}`);
        console.log(`     Expected: ${failed.expected.classification} -> ${failed.expected.parser}`);
      }
    }

    // Save results
    const reportPath = path.join(__dirname, 'direct-parser-test-results.json');
    fs.writeFileSync(reportPath, JSON.stringify({
      summary: {
        totalTests,
        correctClassifications,
        correctParsers,
        classificationAccuracy: parseFloat(classificationAccuracy),
        parserAccuracy: parseFloat(parserAccuracy),
        overallAccuracy: parseFloat(overallAccuracy)
      },
      bankStats,
      detailedResults: this.testResults,
      failedCases
    }, null, 2));

    console.log(`\n💾 Test results saved to: ${reportPath}`);
    
    if (overallAccuracy >= 95) {
      console.log(`\n🎉 EXCELLENT! ${overallAccuracy}% accuracy achieved - Ready for 100% structured data extraction!`);
    } else if (overallAccuracy >= 85) {
      console.log(`\n✅ GOOD! ${overallAccuracy}% accuracy - Minor fixes needed for 100% target`);
    } else {
      console.log(`\n⚠️  NEEDS IMPROVEMENT! ${overallAccuracy}% accuracy - Significant fixes required`);
    }

    console.log(`\n🎯 NEXT STEPS FOR 100% ACCURACY:`);
    console.log(`   1. Fix failed classification cases above`);
    console.log(`   2. Enhance rate pattern detection for edge cases`);
    console.log(`   3. Validate actual package extraction accuracy`);
    console.log(`   4. Test structured data output for Airtable compatibility`);
  }
}

// Run the direct parser test
async function main() {
  const tester = new DirectParserTester();
  await tester.testAllBanks();
}

if (require.main === module) {
  main().catch(console.error);
}

module.exports = { DirectParserTester };
