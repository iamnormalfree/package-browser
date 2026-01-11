// Quick test for CIMB parsing
import { RuleBasedParser } from './src/ai/RuleBasedParser.js';

const testInput = `3 years Fixed Flex
Year 1-3 - 3m Sora + 0.35%
Thereafter - 3m Sora + 1%
Legal subsidy - $2000
Val subsidy - $500
Free conversion after 6 months from 1st disbursement
$1m & above`;

const parser = new RuleBasedParser();
const results = parser.parse(testInput, 'CIMB');

console.log('Parsed results:');
console.log(JSON.stringify(results, null, 2));
