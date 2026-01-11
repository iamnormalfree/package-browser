import { ConversationalRateParser } from './src/ai/conversational/ConversationalRateParser'

// Test messages from real banker examples in more-banks-examples.md
const TEST_MESSAGES = [
  // Original test cases
  {
    message: "For your 1.8M private condo purchase, I can do 2.85% for 3 years, then SORA+1.1% thereafter. Legal subsidy included.",
    bankerAlias: "SCB",
    description: "Hybrid package with explicit amounts and periods",
    expectedOutput: {
      propertyType: ["Private"],
      purpose: ["New"], 
      minLoanAmount: 1800000,
      year1: "FIXED%2.85%",
      year2: "FIXED%2.85%", 
      year3: "FIXED%2.85%",
      thereafter: "RATE%3M SORA: 2.431%Spread: 1.100%",
      legalSubsidy: "Free"
    }
  },
  // Real DBS examples
  {
    message: "Hi! 👋 please see below for updated rates",
    bankerAlias: "DBS",
    description: "Simple greeting with rate announcement",
    expectedOutput: {
      propertyType: ["Private", "HDB"],
      purpose: ["New", "Refinance"]
    }
  },
  {
    message: "Not much changes to BUC other than the FHR easy switch packages for 1.5m and 1.2m loan size",
    bankerAlias: "DBS", 
    description: "Informal BUC package update",
    expectedOutput: {
      minLoanAmount: 1200000 // Should pick up 1.2m as minimum
    }
  },
  {
    message: "🏠 Special DBS BUC Home Loan Package: Start with 0% Loan Spread\n🔥Promo Rates🔥\n• Year 1: 0% + 3M SORA\n• Years 2–4: 0.28% + 3M SORA\n• Thereafter: 0.60% + 3M SORA",
    bankerAlias: "DBS",
    description: "BUC promotional package with emojis",
    expectedOutput: {
      propertyType: ["Private", "HDB"],
      purpose: ["New", "Refinance"],
      year1: "RATE%3M SORA: 2.431%Spread: 0.000%",
      year2: "RATE%3M SORA: 2.431%Spread: 0.280%",
      year3: "RATE%3M SORA: 2.431%Spread: 0.280%",
      year4: "RATE%3M SORA: 2.431%Spread: 0.280%",
      thereafter: "RATE%3M SORA: 2.431%Spread: 0.600%"
    }
  },
  // Real OCBC examples
  {
    message: "Hi all, no more min loan size for our stepdown package now, HDB still min 200k, Private min 300k for purchase. Refi with CR, HDB 300k",
    bankerAlias: "OCBC",
    description: "OCBC informal policy update",
    expectedOutput: {
      propertyType: ["Private", "HDB"],
      purpose: ["New", "Refinance"],
      minLoanAmount: 200000 // Should pick up 200k as minimum
    }
  },
  {
    message: "🔥Stepdown rates🔥\nPackage 3:\nYear 1: ⭐Any size 2.50%⭐\nYear 2 - 2.38%\nYear 3 - 3m sora + 0.50%\nYear 4 - 3m sora + 1.00%",
    bankerAlias: "OCBC",
    description: "OCBC stepdown package with structured rates",
    expectedOutput: {
      propertyType: ["Private", "HDB"],
      purpose: ["New", "Refinance"],
      year1: "FIXED%2.50%",
      year2: "FIXED%2.38%",
      year3: "RATE%3M SORA: 2.431%Spread: 0.500%",
      year4: "RATE%3M SORA: 2.431%Spread: 1.000%"
    }
  },
  // Real HSBC examples
  {
    message: "Can try 0.28% + 1M SORA first 4 years. Subject to approval.",
    bankerAlias: "HSBC",
    description: "HSBC conversational rate offer",
    expectedOutput: {
      propertyType: ["Private", "HDB"],
      purpose: ["New", "Refinance"],
      year1: "RATE%1M SORA: 2.431%Spread: 0.280%",
      year2: "RATE%1M SORA: 2.431%Spread: 0.280%",
      year3: "RATE%1M SORA: 2.431%Spread: 0.280%",
      year4: "RATE%1M SORA: 2.431%Spread: 0.280%"
    }
  },
  // Challenging cases
  {
    message: "Bro, your client very good case. Can give special rate 2.6% first year only ah. After that follow market lor.",
    bankerAlias: "DBS",
    description: "Informal Singapore colloquial with premium client indicators",
    expectedOutput: {
      propertyType: ["Private", "HDB"],
      purpose: ["New", "Refinance"],
      year1: "FIXED%2.60%",
      clientProfile: "premium",
      confidence: 0.65 // Lower due to informal language and missing details
    }
  }
]

async function testConversationalParser() {
  console.log('🧪 Testing Conversational Rate Parser\n')
  
  const parser = new ConversationalRateParser()
  
  for (let i = 0; i < TEST_MESSAGES.length; i++) {
    const test = TEST_MESSAGES[i]
    console.log(`\n📝 Test ${i + 1}: ${test.description}`)
    console.log(`📨 Message: "${test.message}"`)
    console.log(`🏦 Banker: ${test.bankerAlias}`)
    
    try {
      const result = await parser.parseWhatsAppMessage(test.message, test.bankerAlias)
      
      console.log('\n✅ Parsing Results:')
      console.log('📊 Success:', result.success)
      
      if (result.packages && result.packages.length > 0) {
        const pkg = result.packages[0]
        console.log('🎯 Confidence:', (pkg.confidence * 100).toFixed(1) + '%')
        console.log('🏦 Bank:', pkg.extractedData.bank)
        console.log('🏠 Property Type:', pkg.extractedData.propertyType)
        console.log('🎯 Purpose:', pkg.extractedData.purpose)
        console.log('💰 Min Loan Amount:', pkg.extractedData.minLoanAmount?.toLocaleString())
        
        // Rate structure
        console.log('\n📈 Rate Structure:')
        if (pkg.extractedData.year1) console.log('  Year 1:', pkg.extractedData.year1)
        if (pkg.extractedData.year2) console.log('  Year 2:', pkg.extractedData.year2)
        if (pkg.extractedData.year3) console.log('  Year 3:', pkg.extractedData.year3)
        if (pkg.extractedData.thereafter) console.log('  Thereafter:', pkg.extractedData.thereafter)
        
        // Additional info
        if (pkg.extractedData.legalSubsidy) console.log('⚖️  Legal Subsidy:', pkg.extractedData.legalSubsidy)
        if (pkg.extractedData.lockInPeriod) console.log('🔒 Lock-in Period:', pkg.extractedData.lockInPeriod + ' years')
        if (pkg.extractedData.remarks) console.log('📝 Remarks:', pkg.extractedData.remarks)
      }
      
      if (result.messageClassification) {
        console.log('\n🏷️  Message Classification:')
        console.log('   Type:', result.messageClassification.primaryType)
        console.log('   Confidence:', (result.messageClassification.confidence * 100).toFixed(1) + '%')
        console.log('   Suggested Parser:', result.messageClassification.suggestedParser)
        console.log('   Casual Tone:', result.messageClassification.tags.hasCasualTone)
      }
      
      console.log('\n⏱️  Processing Time:', result.processingTime + 'ms')
      
    } catch (error) {
      console.error('❌ Error:', error)
    }
    
    console.log('\n' + '─'.repeat(80))
  }
}

// Additional test for detection capability
function testConversationalDetection() {
  console.log('\n🔍 Testing Conversational Message Detection\n')
  
  const testMessages = [
    // Conversational patterns (should detect as conversational)
    { text: "Can do 2.85% for your client", expected: true },
    { text: "For your 1.8M private condo, special rate 2.6%", expected: true },
    { text: "Bro, your client very good case ah", expected: true },
    { text: "Hi! 👋 please see below for updated rates", expected: true },
    { text: "Not much changes to BUC other than the FHR easy switch", expected: true },
    { text: "Can try 0.28% + 1M SORA first 4 years. Subject to approval.", expected: true },
    { text: "Hi all, no more min loan size for our stepdown package now", expected: true },
    { text: "🔥Stepdown rates🔥", expected: true },
    { text: "Your client loan above 2M can get better rate", expected: true },
    { text: "Let me check what I can do for this client", expected: true },
    
    // Structured patterns (should NOT detect as conversational)
    { text: "STRICTLY NO CIRCULATION", expected: false },
    { text: "Year 1: 2.85% (Fixed)", expected: false },
    { text: "Thereafter: 3M SORA + 0.60%", expected: false },
    { text: "Free conversion anytime to pre-determined 1 Year Lock", expected: false },
    { text: "The rates quoted are subject to change without prior notice", expected: false },
    { text: "3yr fixed 2.05% min 1.5m (No min loan for Treasures customers)", expected: false },
    { text: "Package1:\n2 Year Fixed Rate\nYear1-2:", expected: false },
    
    // Edge cases
    { text: "Standard rate sheet attached", expected: false },
    { text: "Rate: 2.85% (Fixed) for 3 years", expected: false }, // Structured format
    { text: "1M SORA Completed\n400K HDB/500K Pte .4 .4 .5 .75", expected: false }, // OCBC shorthand
    { text: "Y1-4: 1/3M SORA + 0.30%", expected: false } // HSBC structured
  ]
  
  let correct = 0
  const total = testMessages.length
  
  testMessages.forEach((test, index) => {
    const isConversational = ConversationalRateParser.isConversationalMessage(test.text)
    const status = isConversational === test.expected ? '✅' : '❌'
    const isCorrect = isConversational === test.expected
    
    if (isCorrect) correct++
    
    console.log(`${status} Test ${index + 1}: "${test.text.substring(0, 60)}${test.text.length > 60 ? '...' : ''}"`)
    console.log(`   Detected: ${isConversational}, Expected: ${test.expected}`)
    console.log()
  })
  
  const accuracy = (correct / total * 100).toFixed(1)
  console.log(`📊 Detection Accuracy: ${correct}/${total} (${accuracy}%)`)
}

// Run tests
async function runAllTests() {
  try {
    await testConversationalParser()
    testConversationalDetection()
    
    console.log('\n🎉 All tests completed!')
    console.log('\n📋 Next Steps:')
    console.log('1. Integrate with existing AIParser.ts')
    console.log('2. Test with real banker messages') 
    console.log('3. Fine-tune entity extraction patterns')
    console.log('4. Add fuzzy matching for package deduplication')
    
  } catch (error) {
    console.error('💥 Test suite failed:', error)
  }
}

// Run the tests
runAllTests()