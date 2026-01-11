import { RuleBasedParser } from './src/ai/RuleBasedParser';

// Test just the condensed line
const testMessage = "300K HDB 3M SORA .5 .5 .75 .75";

console.log("=== SIMPLE DEBUG TEST ===");
console.log(`Input: "${testMessage}"`);

const parser = new RuleBasedParser();
const results = parser.parse(testMessage, 'OCBC');

console.log(`\nResults: ${results.length} packages extracted`);

// Test the regex directly to confirm it works
const pattern = /^(?<amt>[\d.]+[kKmM])\s+(?<ptype>HDB|Pte|Private)\s+(?<index>[13]M\s+SORA)\s+(?<y1>[\d.]+)\s+(?<y2>[\d.]+)\s+(?<y3>[\d.]+)\s+(?<y4>[\d.]+)(?:\s+([\d.]+))?/i;
const match = testMessage.match(pattern);

console.log(`\nDirect regex test: ${match ? 'MATCH' : 'NO MATCH'}`);
if (match && match.groups) {
  console.log('Groups:', match.groups);
}
