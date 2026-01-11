// Since we can't directly import TypeScript, let's create a simple test
// that simulates the HSBC parsing logic

const hsbcMessage = `HSBC SG60 Promo
Full Docs to be in by 31 July

NO FUNDING REQUIREMENT
💸Min $1,000,000 💸
2 Years Fixed
Y1: 2.00% Fixed 
Y2: 2.00% Fixed 
TA: 1m SORA + 1.00% 
Free conversion after 12mths 
$3500 Cash incentive - With $200k funding 

2 Years Fixed
🍾> $600,000 🍾
🍾Funding Required $200,000🍾
Y1: 2.10% Fixed 
Y2: 2.10% Fixed 
TA: 1m SORA + 1.00% 
Free conversion after 12mths 
Cash incentive $3,500

NO FUNDING REQUIREMENT
💸Min $1,000,000 💸
3 Years Fixed
Y1: 2.10% Fixed 
Y2: 2.10% Fixed 
Y3: 2.10% Fixed 
TA: 1m SORA + 1.00% 
Free conversion after 12mths 
$3500 Cash incentive - With $200k funding 

1 Year Fixed, 2 Year Lock
NO FUNDING REQUIREMENT
💸Min $1,000,000 💸
Y1: 1.95% Fixed 
Y2: 1m SORA + 0.45% 
Y3: 1m SORA + 0.50% 
TA: 1m SORA + 1.00% 
Free conversion after 12mths 

1 Year Fixed, 2 Year Lock
$200,000 FUNDING REQUIREMENT
💸Min $1,000,000 💸
Y1: 1.90% Fixed 
Y2: 1m SORA + 0.45% 
Y3: 1m SORA + 0.50% 
TA: 1m SORA + 1.00% 
Free conversion after 12mths 
Cash incentive - $3500`;

console.log('HSBC Message Analysis:');
console.log('='.repeat(60));

// Analyze the patterns we need to detect
const lines = hsbcMessage.split('\n').map(l => l.trim()).filter(Boolean);

// Test pattern detection
console.log('\n1. Promo Detection:');
const promoMatch = hsbcMessage.match(/^([A-Z]+\s+[A-Z0-9]+\s+Promo)/i);
console.log(`   Promo found: ${promoMatch ? promoMatch[1] : 'None'}`);

// Test deadline detection
console.log('\n2. Deadline Detection:');
const deadlineMatch = hsbcMessage.match(/docs?\s+to\s+be\s+in\s+by\s+([^\n]+)/i);
console.log(`   Deadline found: ${deadlineMatch ? `Docs to be in by ${deadlineMatch[1]}` : 'None'}`);

// Test funding requirement detection
console.log('\n3. Funding Requirements:');
lines.forEach((line, idx) => {
  const fundingMatch = line.match(/(NO FUNDING REQUIREMENT|\$[\d,]+\s+FUNDING REQUIREMENT)/i);
  if (fundingMatch) {
    console.log(`   Line ${idx + 1}: ${fundingMatch[1]}`);
  }
});

// Test min loan detection
console.log('\n4. Min Loan Detection:');
lines.forEach((line, idx) => {
  const minLoanMatch = line.match(/💸Min\s+\$([\d,]+)\s*💸/i);
  if (minLoanMatch) {
    const amount = minLoanMatch[1].replace(/,/g, '');
    console.log(`   Line ${idx + 1}: Min loan $${parseInt(amount).toLocaleString()}`);
  }
});

// Test header detection
console.log('\n5. Section Headers:');
lines.forEach((line, idx) => {
  const headerMatch = line.match(/^(\d+)\s+Years?\s+Fixed/i) || 
                     line.match(/^(\d+)\s+Year\s+Fixed,\s+(\d+)\s+Year\s+Lock/i);
  if (headerMatch) {
    console.log(`   Line ${idx + 1}: ${line}`);
  }
});

// Test rate line detection
console.log('\n6. Rate Lines:');
lines.forEach((line, idx) => {
  const yearMatch = line.match(/^Y(\d+):\s*(.+)$/i);
  const taMatch = line.match(/^TA:\s*(.+)$/i);
  if (yearMatch) {
    console.log(`   Line ${idx + 1}: Year ${yearMatch[1]} = ${yearMatch[2]}`);
  } else if (taMatch) {
    console.log(`   Line ${idx + 1}: Thereafter = ${taMatch[1]}`);
  }
});

console.log('\n' + '='.repeat(60));
console.log('Pattern Analysis Complete');


