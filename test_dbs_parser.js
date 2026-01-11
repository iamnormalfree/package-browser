// Test script to demonstrate DBS parser issue
const { RuleBasedParser } = require('./src/ai/RuleBasedParser.ts');

const dbsRateSheet = `Hi! 👋 please see below for updated rates, please do not circulate thanks (added new Free Conversion Anytime Package)

Completed Property Packages as of 22/07/2025

1yr fixed with FC12
1yr fixed 2.08% (yr 2 and 3: 3m SORA + 0.4%, TA + 1%) min 2m
1yr fixed 2.18% (yr 2 and 3: 3m SORA + 0.4%, TA + 1%) min 1.5m or Treasures w 350k AUM
1yr fixed 2.48% (yr 2 and 3: 3m SORA + 0.50%, TA + 1%) min 1m
1yr fixed 2.5% (yr 2 and 3: 3m SORA + 0.50%, TA + 1%) min 800k
1yr fixed 2.6% (yr 2 and 3: 3m SORA + 0.50%, TA + 1%) min 500k
1yr fixed 2.7% (yr 2 and 3: 3m SORA + 0.5%, TA + 1%) min 300k
-FC12
-2 yr lock-in
-WDTS after 12m
-no penalty for capital repayment after 12m

2yr fixed with FC12
2yr fixed 2.05% min 2m
2yr fixed 2.15% min 1.5m or Treasures w $350k AUM
2yr fixed 2.2% min 1m
2yr fixed 2.25% min 700k
2yr fixed 2.3% min 500k
2yr fixed 2.35% min private 300k, Hdb 200k
2yr fixed 2.65% min 200k`;

console.log('Testing DBS rate sheet parsing...');
const parser = new RuleBasedParser();
const results = parser.parse(dbsRateSheet, 'DBS');

console.log(`\nResults: ${results.length} packages extracted`);
results.forEach((result, i) => {
  console.log(`\nPackage ${i + 1}:`);
  console.log(`  Name: ${result.extractedData.packageName}`);
  console.log(`  Min Loan: ${result.extractedData.minLoanAmount}`);
  console.log(`  Year 1: ${result.extractedData.year1InterestType || result.extractedData.year1Interest + '%'}`);
});
