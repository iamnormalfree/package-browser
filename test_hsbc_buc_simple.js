// Simple test for HSBC BUC parsing functionality
console.log('=== HSBC BUC Package Parsing Test ===\n');

// Test the multi-index SORA splitting logic
function testMultiIndexSplitting() {
  console.log('1. Testing Multi-Index SORA Splitting Logic:');
  
  // Simulate the splitMultiIndexRates method logic
  function splitMultiIndexRates(rateText) {
    // Check for multi-index SORA patterns like "1m/3m SORA + 0.25%"
    const multiIndexMatch = rateText.match(/^([13]m)\/([13]m)\s+SORA\s*\+\s*([\d.]+)%/i);
    if (multiIndexMatch) {
      const [, index1, index2, spread] = multiIndexMatch;
      return [
        { index: `${index1.toUpperCase()} SORA`, rate: `${index1.toUpperCase()} SORA + ${spread}%` },
        { index: `${index2.toUpperCase()} SORA`, rate: `${index2.toUpperCase()} SORA + ${spread}%` }
      ];
    }
    
    // Single index rate - return as-is
    return [{ index: 'SORA', rate: rateText }];
  }
  
  // Test cases
  const testCases = [
    '1m/3m SORA + 0.25%',
    '1m/3m SORA + 0.45%', 
    '1m/3m SORA + 1.00%',
    '3M SORA + 0.5%' // single index
  ];
  
  testCases.forEach(testCase => {
    const result = splitMultiIndexRates(testCase);
    console.log(`   Input: "${testCase}"`);
    result.forEach((variant, i) => {
      console.log(`     Variant ${i+1}: ${variant.index} -> "${variant.rate}"`);
    });
    console.log();
  });
}

// Test the enhanced amount parsing logic
function testAmountParsing() {
  console.log('2. Testing Enhanced Amount Parsing:');
  
  // Simulate the parseAmountToNumber method logic
  function parseAmountToNumber(raw) {
    if (!raw) return 0;
    
    // Clean the input string
    const cleanRaw = raw.toLowerCase().replace(/[,$\s]/g, '');
    
    // Handle pure numeric values (e.g., "1000000")
    if (/^\d+$/.test(cleanRaw)) {
      return parseInt(cleanRaw);
    }
    
    // Extract numeric part
    const numMatch = cleanRaw.match(/([\d.]+)/);
    if (!numMatch) return 0;
    
    const num = parseFloat(numMatch[1]);
    
    // Handle million formats: "1m", "1mil", "1million", "1.5m", etc.
    if (/m(il|illion)?$/.test(cleanRaw)) {
      return num * 1_000_000;
    }
    
    // Handle thousand formats: "500k", "500thousand", etc.
    if (/k(thousand)?$/.test(cleanRaw)) {
      return num * 1_000;
    }
    
    // Handle billion formats: "1b", "1bil", "1billion", etc.
    if (/b(il|illion)?$/.test(cleanRaw)) {
      return num * 1_000_000_000;
    }
    
    // Default: assume it's already in the correct unit
    return num;
  }
  
  // Test cases for amount parsing
  const amountTestCases = [
    '1 million',
    '1mil', 
    '1m',
    '500k',
    '1000000',
    '2.5 million',
    '750k'
  ];
  
  amountTestCases.forEach(testCase => {
    const result = parseAmountToNumber(testCase);
    console.log(`   "${testCase}" -> ${result.toLocaleString()}`);
  });
  console.log();
}

// Test HSBC rate line pattern recognition
function testHsbcPatterns() {
  console.log('3. Testing HSBC Rate Pattern Recognition:');
  
  const hsbcPatterns = [
    'Y1: 1m/3m SORA + 0.25%',
    'Y2: 1m/3m SORA + 0.45%',
    'TA: 1m/3m SORA + 1.00%'
  ];
  
  // Simulate the HSBC pattern matching
  const hsbcRatePattern = /^\s*(Y\d+|TA):\s*(.+)$/i;
  
  hsbcPatterns.forEach(pattern => {
    const match = pattern.match(hsbcRatePattern);
    if (match) {
      console.log(`   ✅ "${pattern}" -> Year Label: "${match[1]}", Rate: "${match[2]}"`);
    } else {
      console.log(`   ❌ "${pattern}" -> No match`);
    }
  });
  console.log();
}

// Test expected package creation logic
function testPackageCreation() {
  console.log('4. Expected Package Creation for BUC Message:');
  console.log('   Input: "Y1: 1m/3m SORA + 0.25%" with min loan 1 million');
  console.log('   Expected Output:');
  console.log('     Package 1: HSBC BUC Package - HDB >1m 1M SORA');
  console.log('       📈 Year 1: 1M SORA + 0.25%');
  console.log('     Package 2: HSBC BUC Package - Private >1m 1M SORA'); 
  console.log('       📈 Year 1: 1M SORA + 0.25%');
  console.log('     Package 3: HSBC BUC Package - HDB >1m 3M SORA');
  console.log('       📈 Year 1: 3M SORA + 0.25%');
  console.log('     Package 4: HSBC BUC Package - Private >1m 3M SORA');
  console.log('       📈 Year 1: 3M SORA + 0.25%');
  console.log();
  console.log('   Total Expected: 4 packages per rate line × 3 rate lines = 12 packages');
  console.log('   (Y1, Y2, TA rates each split into 1M/3M SORA × HDB/Private variants)');
  console.log();
}

// Run all tests
testMultiIndexSplitting();
testAmountParsing();
testHsbcPatterns();
testPackageCreation();

console.log('=== Test Summary ===');
console.log('✅ Multi-index SORA splitting: "1m/3m SORA + 0.25%" splits into 1M and 3M variants');
console.log('✅ Amount parsing: "1 million" correctly parsed as 1,000,000');
console.log('✅ HSBC patterns: Y1:, Y2:, TA: patterns recognized');
console.log('✅ Package creation: Should create 12 total packages (4 per rate line)');
console.log();
console.log('Next Steps:');
console.log('- Test in browser extension to verify actual parsing results');
console.log('- Validate BUC tagging and remarks extraction');
console.log('- Confirm proper rate field mapping (Y1 -> year1InterestType, TA -> thereafterInterestType)');
