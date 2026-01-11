// Test HSBC BUC package parsing with multi-index SORA rates
// Import the built modules (they are ES modules, so we'll use dynamic import)
const fs = require('fs');
const path = require('path');

// Read the built files and evaluate them in a simple way for testing
const testHsbcBucParsing = async () => {

// Sample HSBC BUC message with multi-index SORA rates
const hsbcBucMessage = `
HSBC BUC Package - Special Promotion

Y1: 1m/3m SORA + 0.25%
Y2: 1m/3m SORA + 0.45%
TA: 1m/3m SORA + 1.00%

Min loan: 1 million
Lock-in: 2 years

Features:
- Smartmortgage feature included
- 100% waiver due to sale and purchase
- Complimentary premier upgrade
- No lock in for BUC packages

Funding requirement: $200,000 FUNDING REQUIREMENT
Docs to be in by 31 July 2024
`;

console.log('=== HSBC BUC Package Parsing Test ===\n');

// Test message classification
const classifier = new MessageClassificationService();
const classification = classifier.classifyMessage(hsbcBucMessage);
console.log('1. Message Classification:');
console.log(`   Content Type: ${classification.contentType}`);
console.log(`   Parser Suggestion: ${classification.parserSuggestion}`);
console.log(`   Rate Lines Count: ${classification.rateLines}`);
console.log();

// Test rate parsing with RuleBasedParser
const parser = new RuleBasedParser();
console.log('2. Testing RuleBasedParser.canParse():');
console.log(`   Can Parse: ${parser.canParse(hsbcBucMessage)}`);
console.log();

console.log('3. Parsing packages...');
const packages = parser.parse(hsbcBucMessage);
console.log(`   Packages extracted: ${packages.length}`);
console.log();

// Display extracted packages
packages.forEach((pkg, index) => {
  console.log(`Package ${index + 1}: ${pkg.packageName}`);
  console.log(`   Bank: ${pkg.bankName}`);
  console.log(`   Property Type: ${pkg.propertyType?.join(', ') || 'N/A'}`);
  console.log(`   Min Loan: ${pkg.minLoanAmount || 'N/A'}`);
  console.log(`   Lock-in: ${pkg.lockInPeriod || 0} years`);
  
  // Display rate fields
  if (pkg.year1InterestType) console.log(`   📈 Year 1: ${pkg.year1InterestType}`);
  if (pkg.year2InterestType) console.log(`   📈 Year 2: ${pkg.year2InterestType}`);
  if (pkg.thereafterInterestType) console.log(`   📈 Thereafter: ${pkg.thereafterInterestType}`);
  
  if (pkg.remarks && pkg.remarks.length > 0) {
    console.log(`   💬 Remarks: ${pkg.remarks.join(', ')}`);
  }
  console.log();
});

console.log('=== Test Analysis ===');
console.log('Expected Results:');
console.log('- Should classify as "rate_sheet" (not "promotional")');
console.log('- Should use RuleBasedParser (not LLM)');
console.log('- Should split "1m/3m SORA + 0.25%" into separate 1M SORA and 3M SORA packages');
console.log('- Should create both HDB and Private variants (4 total packages: 2 indices × 2 property types)');
console.log('- Should parse "1 million" as 1,000,000 for min loan amount');
console.log('- Should include BUC tagging in package names');
console.log('- Should extract funding requirement and deadline in remarks');
console.log('- Should properly map Y1, Y2, and TA rates to correct fields');
