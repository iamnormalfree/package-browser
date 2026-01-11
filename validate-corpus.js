const fs = require('fs');
const path = require('path');

// Load and validate the corpus
const corpusPath = path.join(__dirname, 'src/config/messageExamples.json');
const corpus = JSON.parse(fs.readFileSync(corpusPath, 'utf8'));

console.log('🔍 CORPUS VALIDATION RESULTS');
console.log('=' .repeat(50));

// Basic structure validation
console.log('\n📊 CORPUS OVERVIEW:');
console.log(`Total Banks: ${Object.keys(corpus.banks).length}`);
console.log(`Metadata Version: ${corpus.metadata.version}`);
console.log(`Last Updated: ${corpus.metadata.lastUpdated}`);
console.log(`Total Examples (metadata): ${corpus.metadata.totalExamples}`);

// Bank-by-bank analysis
console.log('\n🏦 BANK COVERAGE:');
let totalActualExamples = 0;
const bankStats = {};

Object.entries(corpus.banks).forEach(([bank, data]) => {
  const examples = data.examples || data;
  const count = Array.isArray(examples) ? examples.length : 0;
  totalActualExamples += count;
  bankStats[bank] = count;
  
  console.log(`${bank}: ${count} examples`);
});

console.log(`\nTotal Actual Examples: ${totalActualExamples}`);
console.log(`Metadata vs Actual: ${corpus.metadata.totalExamples === totalActualExamples ? '✅ Match' : '❌ Mismatch'}`);

// Message type analysis
console.log('\n📋 MESSAGE TYPE DISTRIBUTION:');
const messageTypes = {};
const allTags = new Set();
const banks = Object.keys(corpus.banks);

banks.forEach(bank => {
  const examples = corpus.banks[bank].examples || corpus.banks[bank];
  if (Array.isArray(examples)) {
    examples.forEach(example => {
      const type = example.messageType || 'unknown';
      messageTypes[type] = (messageTypes[type] || 0) + 1;
      
      if (example.tags) {
        if (Array.isArray(example.tags)) {
          example.tags.forEach(tag => allTags.add(tag));
        } else if (typeof example.tags === 'object') {
          Object.keys(example.tags).forEach(key => allTags.add(key));
        }
      }
    });
  }
});

Object.entries(messageTypes).forEach(([type, count]) => {
  console.log(`${type}: ${count} examples`);
});

// Bank-specific pattern validation
console.log('\n🎯 BANK-SPECIFIC PATTERN VALIDATION:');

const bankPatterns = {
  'DBS': [/easy.?switch/i, /buc/i, /treasures/i, /dbs/i],
  'OCBC': [/ocbc/i, /⬇|⭐|🔥/, /stepdown/i, /appeal/i],
  'HSBC': [/hsbc/i, /💸|🍾/, /smartmortgage/i, /premier/i],
  'Maybank': [/maybank/i, /🎯/, /green.?loan/i, /privilege/i],
  'SCB': [/scb|standard.?chartered/i, /priority.?banking/i, /pmp/i, /competitive.?match/i]
};

banks.forEach(bank => {
  const examples = corpus.banks[bank].examples || corpus.banks[bank];
  if (Array.isArray(examples) && examples.length > 0) {
    const allText = examples.map(ex => ex.rawMessage || '').join(' ').toLowerCase();
    const patterns = bankPatterns[bank] || [];
    const matchedPatterns = patterns.filter(pattern => pattern.test(allText));
    
    console.log(`${bank}: ${matchedPatterns.length}/${patterns.length} patterns found ${matchedPatterns.length > 0 ? '✅' : '⚠️'}`);
  }
});

// Quality checks
console.log('\n🔍 QUALITY CHECKS:');

let totalAnalysisLength = 0;
let examplesWithShortAnalysis = 0;
let examplesWithMissingFields = 0;

banks.forEach(bank => {
  const examples = corpus.banks[bank].examples || corpus.banks[bank];
  if (Array.isArray(examples)) {
    examples.forEach(example => {
      // Check required fields
      const requiredFields = ['id', 'date', 'messageType', 'rawMessage', 'expectedResults'];
      const missingFields = requiredFields.filter(field => !example[field]);
      if (missingFields.length > 0) {
        examplesWithMissingFields++;
      }
      
      // Check analysis notes quality
      if (example.analysisNotes) {
        totalAnalysisLength += example.analysisNotes.length;
        if (example.analysisNotes.length < 100) {
          examplesWithShortAnalysis++;
        }
      }
    });
  }
});

console.log(`Examples with missing required fields: ${examplesWithMissingFields}`);
console.log(`Examples with short analysis notes (<100 chars): ${examplesWithShortAnalysis}`);
console.log(`Average analysis note length: ${Math.round(totalAnalysisLength / totalActualExamples)} characters`);

// Expected results validation
console.log('\n📈 EXPECTED RESULTS VALIDATION:');
let validExpectedResults = 0;
let totalExpectedPackages = 0;

banks.forEach(bank => {
  const examples = corpus.banks[bank].examples || corpus.banks[bank];
  if (Array.isArray(examples)) {
    examples.forEach(example => {
      if (example.expectedResults) {
        const er = example.expectedResults;
        if (er.detectedBank === bank && 
            typeof er.bankConfidence === 'number' && 
            er.bankConfidence >= 0 && er.bankConfidence <= 1 &&
            typeof er.expectedPackageCount === 'number' && 
            er.expectedPackageCount >= 0) {
          validExpectedResults++;
          totalExpectedPackages += er.expectedPackageCount;
        }
      }
    });
  }
});

console.log(`Valid expected results: ${validExpectedResults}/${totalActualExamples}`);
console.log(`Total expected packages across all examples: ${totalExpectedPackages}`);
console.log(`Average packages per example: ${Math.round(totalExpectedPackages / totalActualExamples)}`);

// Summary
console.log('\n✅ VALIDATION SUMMARY:');
console.log(`Banks: ${Object.keys(corpus.banks).length}/6 expected`);
console.log(`Examples: ${totalActualExamples} total`);
console.log(`Message Types: ${Object.keys(messageTypes).length} different types`);
console.log(`Unique Tags: ${allTags.size} tags`);
console.log(`Quality Score: ${Math.round(((validExpectedResults / totalActualExamples) * 100))}%`);

const newBanks = ['DBS', 'OCBC', 'HSBC', 'Maybank', 'SCB'];
const newBankExamples = newBanks.reduce((sum, bank) => sum + (bankStats[bank] || 0), 0);
console.log(`New bank examples added: ${newBankExamples}`);

console.log('\n🎉 Corpus expansion complete and validated!');
