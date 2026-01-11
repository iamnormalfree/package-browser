import { RuleBasedParser } from './src/ai/RuleBasedParser';

const ocbcMessage = `STRICTLY NO CIRCULATION
As of 19/07/2025

300K HDB 3M SORA .5 .5 .75 .75 

1M SORA Completed
400K HDB/500K Pte .45 .45 .5 .75 
600K Pte .38 .38 .5 .75 
800K Pte .35 .35 .5 .75 

1.3M PUR ⬇
+ 350K Fresh Funds / Exisiting ⬆
.3 .35 .5 .75 

2M + 350K FF 
.3 .3 .5 .75 ⬆

-
BUC 300K no CR
1m SORA .35 .35 .35 .35 .6 
3m SORA .28 .28 .3 .3 .6 

BUC 600K no CR 
Try 1m SORA .32 .32 .32 .32 .6 

BUC 700K no CR 
1m SORA .3 .3 .3 .3 .6 

BUC 800K (2K CR appeal)
3m SORA .28 .28 .3 .3 .6 

BUC 1m 
1m SORA .28 .28 .28 .28 .6 appeal
No CR

BUC 1.5m 
Year 1: 3m SORA + 0% 
Year 2-4: 3m SORA + 0.28% 
TA: 3m SORA + 0.60% 
No CR

BUC 1M 
Year 1-4: 1m SORA + 0.30% 
OR 
Year 1-4: 3m SORA + 0.28% 
Cash reward for purchase $2500 
2M - Cash reward for purchase $3500 🆕

-
2Yr Fixed 🆕
Can appeal FWDTS
2yr fixed 2% min 2m
2yr fixed 2.1% min 1.5m refi /1m pur
2yr fixed 2.15% min 1m
2yr fixed 2.2% min 700k 
2yr fixed 2.25% min 500k
2yr fixed 2.32% min 200k HDB/300k PTE

3Yr Fixed 🆕
Cannot appeal FWDTS
3yr fixed 1.95% min 2m
3yr fixed 1.96% min 1.5m refi /1m pur
3yr fixed 1.98% min 1m 
3yr fixed 2.05% min 700k
3yr fixed 2.2% min 500k
3yr fixed 2.28% min 200k HDB/300k PTE

Rates subject to changes and approval`;

const parser = new RuleBasedParser();
const results = parser.parse(ocbcMessage, 'OCBC');

console.log(`\n=== OCBC PARSING RESULTS ===`);
console.log(`Total packages extracted: ${results.length}`);
console.log(`\nPackage details:`);

results.forEach((result, index) => {
  const pkg = result.extractedData;
  console.log(`\n${index + 1}. ${pkg.packageName}`);
  console.log(`   Min loan: $${pkg.minLoanAmount?.toLocaleString() || 'N/A'}`);
  console.log(`   Property: ${pkg.propertyType?.join(', ') || 'N/A'}`);
  console.log(`   Lock-in: ${pkg.lockInPeriod || 0} years`);
  console.log(`   Confidence: ${result.confidence}`);
  
  // Show rate structure
  const rates = [];
  for (let i = 1; i <= 5; i++) {
    const rate = (pkg as any)[`year${i}Interest`];
    const type = (pkg as any)[`year${i}InterestType`];
    if (rate !== undefined || type) {
      rates.push(`Y${i}: ${type || rate + '%'}`);
    }
  }
  if ((pkg as any).thereafterInterest !== undefined || (pkg as any).thereafterInterestType) {
    rates.push(`TA: ${(pkg as any).thereafterInterestType || (pkg as any).thereafterInterest + '%'}`);
  }
  if (rates.length > 0) {
    console.log(`   Rates: ${rates.join(', ')}`);
  }
});

console.log(`\n=== SUMMARY ===`);
console.log(`Expected: 30+ packages`);
console.log(`Extracted: ${results.length} packages`);
console.log(`Success: ${results.length >= 30 ? 'YES' : 'NO - Need more work'}`);
