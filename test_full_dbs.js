// Test the full DBS rate sheet parsing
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

2 years fixed Free Conversion Anytime (FCA)
2yr fixed 2.10% min 2m
2yr fixed 2.20% min 1.5m or Treasures w $350k
2yr fixed 2.25% min 1m
2yr fixed 2.30% min 700k

2yr fixed with FC12
2yr fixed 2.05% min 2m
2yr fixed 2.15% min 1.5m or Treasures w $350k AUM
2yr fixed 2.2% min 1m
2yr fixed 2.25% min 700k
2yr fixed 2.3% min 500k
2yr fixed 2.35% min private 300k, Hdb 200k
2yr fixed 2.65% min 200k

3yr fixed with FC12
3yr fixed 1.98% min 2m
3yr fixed 1.99% min 1.5m (No min loan for Treasures customers with $350k AUM)
3yr fixed 2.00% min 1m
3yr fixed 2.10% min 700k
3yr fixed 2.25% min 500k
3yr fixed 2.3% min 300k, Hdb 200k
3yr fixed 2.42% min 200k
3yr fixed 2.75% min 100k`;

console.log('Testing full DBS rate sheet...');
console.log('Lines to test:');
const lines = dbsRateSheet.split('\n').filter(line => line.trim());
lines.forEach((line, i) => {
  const regex = /^(\d+)yr\s+fixed\s+([\d.]+)%(?:\s+\(([^)]+)\))?\s+min\s+([\d.]+)([kmKM])(?:\s+(.*))?$/i;
  if (regex.test(line)) {
    console.log(`Line ${i+1}: MATCHES - "${line}"`);
  }
});

console.log('\nExpected to extract approximately 20+ packages from this DBS rate sheet.');
