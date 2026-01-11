import { RuleBasedParser } from './src/ai/RuleBasedParser';

// Test the exact line that should be matching
const testLine = "300K HDB 3M SORA .5 .5 .75 .75";

console.log("=== PARSER FLOW DEBUG ===");
console.log(`Testing line: "${testLine}"`);

// Test the regex pattern directly
const format1Pattern = /^(?<amt>[\d.]+[kKmM])\s+(?<ptype>HDB|Pte|Private)\s+(?<index>[13]M\s+SORA)\s+(?<y1>[\d.]+)\s+(?<y2>[\d.]+)\s+(?<y3>[\d.]+)\s+(?<y4>[\d.]+)(?:\s+([\d.]+))?/i;

console.log("\n1. Testing regex pattern directly:");
const directMatch = testLine.match(format1Pattern);
if (directMatch) {
  console.log("✅ Direct regex match successful:", directMatch.groups);
} else {
  console.log("❌ Direct regex match failed");
}

// Test with parser
console.log("\n2. Testing with parser:");
const parser = new RuleBasedParser();

// Override console.log temporarily to capture debug output
const originalLog = console.log;
const debugOutput: string[] = [];
console.log = (...args: any[]) => {
  const message = args.join(' ');
  debugOutput.push(message);
  originalLog(...args);
};

const results = parser.parse(testLine, 'OCBC');

// Restore console.log
console.log = originalLog;

console.log(`\nParser results: ${results.length} packages`);
if (results.length > 0) {
  results.forEach((result, idx) => {
    console.log(`${idx + 1}. ${result.extractedData.packageName}`);
  });
} else {
  console.log("No packages extracted");
}

console.log("\n3. Debug output analysis:");
const relevantDebugLines = debugOutput.filter(line => 
  line.includes('Testing Format 1') || 
  line.includes('MATCHED') ||
  line.includes('Added condensed line package')
);

if (relevantDebugLines.length > 0) {
  relevantDebugLines.forEach(line => console.log(`  ${line}`));
} else {
  console.log("  No relevant debug output found - pattern matching may not be reached");
}

console.log("\n4. All debug lines containing 'Format 1':");
debugOutput.filter(line => line.includes('Format 1')).forEach(line => console.log(`  ${line}`));
