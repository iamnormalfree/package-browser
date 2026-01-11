const { RuleBasedParser } = require('./dist/src/ai/RuleBasedParser.js');

const parser = new RuleBasedParser();

// Test OCBC condensed format
const ocbcSample = `3 years Fixed
300K HDB 3M SORA .5 .5 .75 .75
500K Pte 3M SORA .3 .35 .5 .75`;

console.log('=== Testing OCBC condensed format ===');
const ocbcResults = parser.parse(ocbcSample, 'OCBC');
console.log(`Found ${ocbcResults.length} packages`);
ocbcResults.forEach((pkg, i) => {
  console.log(`Package ${i+1}: ${pkg.extractedData.packageName}`);
  console.log(`  Min loan: ${pkg.extractedData.minLoanAmount}`);
  console.log(`  Property: ${pkg.extractedData.propertyType}`);
  console.log(`  Y1 rate: ${pkg.extractedData.year1Interest}`);
});

// Test UOB floating format
const uobSample = `3 years Fixed
Y1-2: 0.40% + 3M SORA (Pte >500k / HDB >500k)
Y3: 0.60% + 3M SORA (Pte >500k / HDB >500k)`;

console.log('\n=== Testing UOB floating format ===');
const uobResults = parser.parse(uobSample, 'UOB');
console.log(`Found ${uobResults.length} packages`);
uobResults.forEach((pkg, i) => {
  console.log(`Package ${i+1}: ${pkg.extractedData.packageName}`);
  console.log(`  Y1 rate type: ${pkg.extractedData.year1InterestType}`);
  console.log(`  Y2 rate type: ${pkg.extractedData.year2InterestType}`);
});

// Test HSBC header format
const hsbcSample = `3Yr Fixed
Y1-3: 2.25% (Pte >500k / HDB >500k)`;

console.log('\n=== Testing HSBC header format ===');
const hsbcResults = parser.parse(hsbcSample, 'HSBC');
console.log(`Found ${hsbcResults.length} packages`);
hsbcResults.forEach((pkg, i) => {
  console.log(`Package ${i+1}: ${pkg.extractedData.packageName}`);
  console.log(`  Lock-in: ${pkg.extractedData.lockInPeriod}`);
});
