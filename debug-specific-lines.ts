import { RuleBasedParser } from './src/ai/RuleBasedParser';

// Test just the problematic lines that should be creating packages
const specificLines = [
  "300K HDB 3M SORA .5 .5 .75 .75",
  "400K HDB/500K Pte .45 .45 .5 .75", 
  "600K Pte .38 .38 .5 .75",
  "800K Pte .35 .35 .5 .75"
];

console.log("=== TESTING SPECIFIC CONDENSED LINES ===\n");

specificLines.forEach((line, index) => {
  console.log(`${index + 1}. Testing line: "${line}"`);
  
  const parser = new RuleBasedParser();
  const results = parser.parse(line, 'OCBC');
  
  console.log(`   Packages extracted: ${results.length}`);
  results.forEach((result, idx) => {
    const pkg = result.extractedData;
    console.log(`   ${idx + 1}. ${pkg.packageName}`);
    console.log(`      Min loan: $${pkg.minLoanAmount?.toLocaleString() || 'N/A'}`);
    console.log(`      Property: ${pkg.propertyType?.join(', ') || 'N/A'}`);
  });
  console.log("");
});

// Now test the full message but with more focused debugging
console.log("\n=== TESTING FULL MESSAGE WITH LINE-BY-LINE TRACKING ===");

const fullMessage = `300K HDB 3M SORA .5 .5 .75 .75 

1M SORA Completed
400K HDB/500K Pte .45 .45 .5 .75 
600K Pte .38 .38 .5 .75 
800K Pte .35 .35 .5 .75`;

const parser = new RuleBasedParser();
const fullResults = parser.parse(fullMessage, 'OCBC');

console.log(`\nFull message - Total packages: ${fullResults.length}`);
fullResults.forEach((result, idx) => {
  const pkg = result.extractedData;
  console.log(`${idx + 1}. ${pkg.packageName} (${pkg.minLoanAmount ? '$' + pkg.minLoanAmount.toLocaleString() : 'N/A'})`);
});
