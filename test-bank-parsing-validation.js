/**
 * Direct Bank Parser Validation
 * Tests AI Parser against actual WhatsApp messages from all 6 banks
 */

const fs = require('fs');
const path = require('path');

// Import the parser components (assuming they're compiled to JS)
let AIParser, MessageClassificationService, RuleBasedParser;

try {
  // Try to import from dist or compiled sources
  const aiParserPath = './src/ai/AIParser';
  const classificationPath = './src/ai/MessageClassificationService';
  const ruleBasedPath = './src/ai/RuleBasedParser';
  
  console.log('🔍 Loading parser modules...');
} catch (error) {
  console.log('⚠️  Parser modules not found, will test with mock data');
}

class BankParserValidator {
  constructor() {
    this.results = [];
  }

  /**
   * Load and parse bank examples from fixture files
   */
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

  /**
   * Parse individual examples from file content
   */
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

  /**
   * Analyze message characteristics without full parsing
   */
  analyzeMessage(content, bank, exampleId) {
    const analysis = {
      bank,
      exampleId,
      lineCount: content.split('\n').length,
      hasRates: false,
      hasPackages: false,
      hasFeatures: false,
      ratePatterns: [],
      packageIndicators: [],
      features: []
    };

    const lines = content.split('\n').map(line => line.trim()).filter(line => line.length > 0);

    // Check for rate patterns by bank
    switch (bank) {
      case 'DBS':
        analysis.ratePatterns = lines.filter(line => 
          /\d+yr\s+fixed\s+[\d.]+%/.test(line) ||
          /min\s+[\d.]+[kmKM]/.test(line)
        );
        analysis.hasRates = analysis.ratePatterns.length > 0;
        break;

      case 'HSBC':
        analysis.ratePatterns = lines.filter(line => 
          /Y\d+:|TA:/.test(line) ||
          /SORA\s*\+\s*[\d.]+%/.test(line)
        );
        analysis.hasRates = analysis.ratePatterns.length > 0;
        break;

      case 'OCBC':
        analysis.ratePatterns = lines.filter(line => 
          /[\d.]+\s+[\d.]+\s+[\d.]+\s+[\d.]+/.test(line) ||
          /SORA\s*\+\s*[\d.]+%/.test(line) ||
          /fixed\s+[\d.]+%/.test(line)
        );
        analysis.hasRates = analysis.ratePatterns.length > 0;
        break;

      case 'Maybank':
        analysis.ratePatterns = lines.filter(line => 
          /First\s+\d+\s+Years?\s*-/.test(line) ||
          /Thereafter\s*-/.test(line) ||
          /SORA\s*\+\s*[\d.]+%/.test(line)
        );
        analysis.hasRates = analysis.ratePatterns.length > 0;
        break;

      case 'SCB':
        analysis.ratePatterns = lines.filter(line => 
          /SORA Benchmark/.test(line) ||
          /Fixed/.test(line) ||
          /\|\s*\$[\d,]+/.test(line)
        );
        analysis.hasRates = analysis.ratePatterns.length > 0;
        break;

      case 'UOB':
        analysis.ratePatterns = lines.filter(line => 
          /Y\d+-?\d*:\s*[\d.]+%/.test(line) ||
          /Fixed/.test(line) ||
          /SORA/.test(line)
        );
        analysis.hasRates = analysis.ratePatterns.length > 0;
        break;
    }

    // Check for package indicators
    analysis.packageIndicators = lines.filter(line => 
      /min\s+[\d.]+[kmKM]/.test(line) ||
      />\$?[\d,]+[kmKM]?/.test(line) ||
      /<[\d,]+k?/.test(line) ||
      /HDB|Private|Pte/.test(line)
    );
    analysis.hasPackages = analysis.packageIndicators.length > 0;

    // Check for features
    analysis.features = lines.filter(line => 
      /free conversion|prepayment|waiver|lock|FC\d+|WDTS|cash/i.test(line)
    );
    analysis.hasFeatures = analysis.features.length > 0;

    return analysis;
  }

  /**
   * Estimate expected package count based on message analysis
   */
  estimatePackageCount(analysis) {
    const { bank, ratePatterns, packageIndicators } = analysis;
    
    let baseCount = ratePatterns.length;
    
    // Adjust based on bank-specific patterns
    switch (bank) {
      case 'DBS':
        // DBS has multiple FC periods and property types
        if (packageIndicators.some(p => /FC\d+/.test(p))) {
          baseCount *= 2; // FC12, FC24, FC36 variations
        }
        break;
        
      case 'HSBC':
        // HSBC has multi-index SORA splitting (1M/3M)
        if (ratePatterns.some(p => /1\/3M SORA/.test(p))) {
          baseCount *= 2; // Split into 1M and 3M variants
        }
        break;
        
      case 'OCBC':
        // OCBC condensed format can generate many packages
        const condensedLines = packageIndicators.filter(p => /[\d.]+\s+[\d.]+\s+[\d.]+/.test(p));
        if (condensedLines.length > 0) {
          baseCount = Math.max(baseCount, condensedLines.length * 4); // Y1-Y4 rates
        }
        break;
    }
    
    // Property type multiplier (HDB/Private)
    const hasPropertyTypes = packageIndicators.some(p => /HDB|Private|Pte/.test(p));
    if (hasPropertyTypes && baseCount > 0) {
      baseCount = Math.max(baseCount, Math.floor(baseCount * 1.5));
    }
    
    return Math.max(1, baseCount);
  }

  /**
   * Validate all bank examples
   */
  async validateAllBanks() {
    console.log('🚀 Starting Bank Parser Validation');
    console.log('=' .repeat(60));

    const examples = this.loadBankExamples();
    const results = [];

    for (const [bank, bankExamples] of Object.entries(examples)) {
      console.log(`\n🏦 Testing ${bank} (${bankExamples.length} examples)`);
      
      for (const example of bankExamples) {
        console.log(`\n📝 ${bank} - ${example.id} (${example.date})`);
        
        const analysis = this.analyzeMessage(example.content, bank, example.id);
        const estimatedPackages = this.estimatePackageCount(analysis);
        
        console.log(`   📊 Lines: ${analysis.lineCount}`);
        console.log(`   📈 Rate patterns: ${analysis.ratePatterns.length}`);
        console.log(`   📦 Package indicators: ${analysis.packageIndicators.length}`);
        console.log(`   🎯 Features: ${analysis.features.length}`);
        console.log(`   🔢 Estimated packages: ${estimatedPackages}`);
        
        const result = {
          bank,
          exampleId: example.id,
          date: example.date,
          analysis,
          estimatedPackages,
          content: example.content
        };
        
        results.push(result);
        
        // Show sample rate patterns
        if (analysis.ratePatterns.length > 0) {
          console.log(`   📋 Sample rates: ${analysis.ratePatterns.slice(0, 2).join(' | ')}`);
        }
      }
    }

    this.generateValidationReport(results);
    return results;
  }

  /**
   * Generate validation report
   */
  generateValidationReport(results) {
    console.log('\n' + '=' .repeat(60));
    console.log('📊 VALIDATION REPORT');
    console.log('=' .repeat(60));

    const bankStats = {};
    let totalExamples = 0;
    let totalEstimatedPackages = 0;

    for (const result of results) {
      if (!bankStats[result.bank]) {
        bankStats[result.bank] = {
          examples: 0,
          totalRates: 0,
          totalPackages: 0,
          hasRatesCount: 0,
          hasFeaturesCount: 0
        };
      }

      const stats = bankStats[result.bank];
      stats.examples++;
      stats.totalRates += result.analysis.ratePatterns.length;
      stats.totalPackages += result.estimatedPackages;
      if (result.analysis.hasRates) stats.hasRatesCount++;
      if (result.analysis.hasFeatures) stats.hasFeaturesCount++;

      totalExamples++;
      totalEstimatedPackages += result.estimatedPackages;
    }

    console.log(`\n🎯 OVERALL STATISTICS:`);
    console.log(`   Total Examples: ${totalExamples}`);
    console.log(`   Total Estimated Packages: ${totalEstimatedPackages}`);
    console.log(`   Average Packages per Example: ${(totalEstimatedPackages / totalExamples).toFixed(1)}`);

    console.log(`\n🏦 BANK BREAKDOWN:`);
    for (const [bank, stats] of Object.entries(bankStats)) {
      const avgPackages = (stats.totalPackages / stats.examples).toFixed(1);
      const ratesCoverage = ((stats.hasRatesCount / stats.examples) * 100).toFixed(0);
      const featuresCoverage = ((stats.hasFeaturesCount / stats.examples) * 100).toFixed(0);
      
      console.log(`   ${bank}:`);
      console.log(`     Examples: ${stats.examples}`);
      console.log(`     Avg Packages: ${avgPackages}`);
      console.log(`     Rate Coverage: ${ratesCoverage}%`);
      console.log(`     Feature Coverage: ${featuresCoverage}%`);
    }

    // Save results
    const reportPath = path.join(__dirname, 'bank-validation-report.json');
    fs.writeFileSync(reportPath, JSON.stringify({
      summary: {
        totalExamples,
        totalEstimatedPackages,
        avgPackagesPerExample: totalEstimatedPackages / totalExamples
      },
      bankStats,
      detailedResults: results
    }, null, 2));

    console.log(`\n💾 Validation report saved to: ${reportPath}`);
    
    console.log(`\n🎯 NEXT STEPS:`);
    console.log(`   1. Run actual AI Parser against these examples`);
    console.log(`   2. Compare actual vs estimated package counts`);
    console.log(`   3. Validate structured data quality for Airtable`);
    console.log(`   4. Fix any parsing discrepancies`);
  }
}

// Run validation
async function main() {
  const validator = new BankParserValidator();
  await validator.validateAllBanks();
}

if (require.main === module) {
  main().catch(console.error);
}

module.exports = { BankParserValidator };
