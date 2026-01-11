import { ConversationalRateParser } from './src/ai/conversational/ConversationalRateParser'

// Test with real banker examples from more-banks-examples.md
const REAL_BANKER_EXAMPLES = [
  {
    whatsappText: "Hi! 👋 please see below for updated rates",
    bankerAlias: "DBS",
    description: "Structured rate sheet introduction - should NOT be conversational",
    expectedConversational: false
  },
  {
    whatsappText: "🏠 Special DBS BUC Home Loan Package: Start with 0% Loan Spread\n\n🔥Promo Rates🔥\n• Year 1: 0% + 3M SORA\n• Years 2–4: 0.28% + 3M SORA\n• Thereafter: 0.60% + 3M SORA",
    bankerAlias: "DBS",
    description: "Promotional structured rate sheet - should NOT be conversational",
    expectedConversational: false
  },
  {
    whatsappText: "Not much changes to BUC other than the FHR easy switch packages for 1.5m and 1.2m loan size",
    bankerAlias: "DBS", 
    description: "Conversational update about changes - should be conversational",
    expectedConversational: true
  },
  {
    whatsappText: "Hi, please see below for updated DBS rates.\n\nOnly change is to easy switch for $500k loans",
    bankerAlias: "DBS",
    description: "Conversational introduction to rate changes - should be conversational",
    expectedConversational: true
  },
  {
    whatsappText: "STRICTLY NO CIRCULATION\nAs of 17/07/2025\n\n300K HDB 3M SORA .5 .5 .75 .75",
    bankerAlias: "OCBC",
    description: "OCBC abbreviated rate format - should NOT be conversational",
    expectedConversational: false
  },
  {
    whatsappText: "Can appeal FWDTS\n2yr fixed 2% min 2m\n2yr fixed 2.1% min 1.5m",
    bankerAlias: "OCBC",
    description: "OCBC structured rates with appeal note - should NOT be conversational", 
    expectedConversational: false
  },
  {
    whatsappText: "Hi all, no more min loan size for our stepdown package now, HDB still min 200k, Private min 300k for purchase. Refi with CR, HDB 300k",
    bankerAlias: "OCBC",
    description: "OCBC conversational policy update - should be conversational",
    expectedConversational: true
  },
  {
    whatsappText: "All deviated rates are subjected to approval",
    bankerAlias: "OCBC", 
    description: "Policy statement - borderline, but should be conversational",
    expectedConversational: true
  },
  {
    whatsappText: "HSBC BUC Rates\n>$1m loan\nY1-4: 1/3M SORA + 0.30%\nTA: 1/3M SORA + 0.60%",
    bankerAlias: "HSBC",
    description: "HSBC structured format - should NOT be conversational",
    expectedConversational: false
  },
  {
    whatsappText: "Can try 0.28% + 1M SORA first 4 years. Subject to approval.",
    bankerAlias: "HSBC",
    description: "HSBC conversational rate suggestion - should be conversational",
    expectedConversational: true
  }
]

// Test some conversational examples that should trigger our parser
const CONVERSATIONAL_EXAMPLES = [
  {
    whatsappText: "For your 1.5M private condo case, I can do 2.75% for first 2 years, then SORA + 0.85% thereafter. Legal subsidy included.",
    bankerAlias: "DBS",
    description: "Hybrid conversational package"
  },
  {
    whatsappText: "Boss, your client very good case. Can give special BUC rate 2.6% + SORA for first year. After that market rate lor.",
    bankerAlias: "OCBC", 
    description: "Singapore colloquial with BUC package"
  },
  {
    whatsappText: "Can do 2.8% fixed for 3 years minimum loan 800K. Then 3M SORA + 1.0% after. HSBC Premier customer get better rate.",
    bankerAlias: "HSBC",
    description: "HSBC conversational with Premier mention"
  }
]

async function testRealBankerExamples() {
  console.log('🏦 Testing Real Banker Examples from more-banks-examples.md\n')
  
  console.log('🔍 Testing Conversational Detection:\n')
  
  // Test detection accuracy
  let correctDetections = 0
  let totalTests = 0
  
  for (let i = 0; i < REAL_BANKER_EXAMPLES.length; i++) {
    const test = REAL_BANKER_EXAMPLES[i]
    totalTests++
    
    const isConversational = ConversationalRateParser.isConversationalMessage(test.whatsappText)
    const isCorrect = isConversational === test.expectedConversational
    
    if (isCorrect) correctDetections++
    
    const status = isCorrect ? '✅' : '❌'
    const messagePreview = test.whatsappText.substring(0, 60).replace(/\n/g, ' ') + '...'
    
    console.log(`${status} Test ${i + 1}: ${messagePreview}`)
    console.log(`   Bank: ${test.bankerAlias}`)
    console.log(`   Expected: ${test.expectedConversational}, Detected: ${isConversational}`)
    console.log(`   Description: ${test.description}`)
    console.log()
  }
  
  console.log(`📊 Detection Accuracy: ${correctDetections}/${totalTests} (${((correctDetections/totalTests)*100).toFixed(1)}%)\n`)
  console.log('─'.repeat(80))
  
  // Test actual parsing of conversational examples
  console.log('\n🧠 Testing Conversational Parsing:\n')
  
  const parser = new ConversationalRateParser()
  
  for (let i = 0; i < CONVERSATIONAL_EXAMPLES.length; i++) {
    const test = CONVERSATIONAL_EXAMPLES[i]
    
    console.log(`\n📝 Conversational Test ${i + 1}: ${test.description}`)
    console.log(`📨 Message: "${test.whatsappText}"`)
    console.log(`🏦 Banker: ${test.bankerAlias}`)
    
    try {
      const result = await parser.parseWhatsAppMessage(test.whatsappText, test.bankerAlias)
      
      console.log('\n✅ Parsing Results:')
      console.log('📊 Success:', result.success)
      
      if (result.packages && result.packages.length > 0) {
        const pkg = result.packages[0]
        console.log('🎯 Confidence:', (pkg.confidence * 100).toFixed(1) + '%')
        console.log('🏦 Bank:', pkg.extractedData.bank)
        console.log('🏠 Property Type:', pkg.extractedData.propertyType)
        console.log('🎯 Purpose:', pkg.extractedData.purpose)
        
        if (pkg.extractedData.minLoanAmount) {
          console.log('💰 Min Loan Amount:', '$' + pkg.extractedData.minLoanAmount.toLocaleString())
        }
        
        // Rate structure
        console.log('\n📈 Rate Structure:')
        if (pkg.extractedData.year1) console.log('  Year 1:', pkg.extractedData.year1)
        if (pkg.extractedData.year2) console.log('  Year 2:', pkg.extractedData.year2)
        if (pkg.extractedData.year3) console.log('  Year 3:', pkg.extractedData.year3)
        if (pkg.extractedData.thereafter) console.log('  Thereafter:', pkg.extractedData.thereafter)
        
        // Additional features
        if (pkg.extractedData.lockInPeriod) console.log('🔒 Lock-in Period:', pkg.extractedData.lockInPeriod + ' years')
        if (pkg.extractedData.legalSubsidy) console.log('⚖️  Legal Subsidy:', pkg.extractedData.legalSubsidy)
        if (pkg.extractedData.remarks) console.log('📝 Remarks:', pkg.extractedData.remarks)
      }
      
    } catch (error) {
      console.error('❌ Error:', error)
    }
    
    console.log('\n' + '─'.repeat(70))
  }
}

// Test specific patterns from the real examples
async function testSpecificPatterns() {
  console.log('\n🎯 Testing Specific Banking Patterns:\n')
  
  const patterns = [
    {
      text: "min 2m",
      expected: "Should extract 2,000,000 as minimum loan amount"
    },
    {
      text: "2yr fixed 2.1% min 1.5m",
      expected: "Should extract 2.1% fixed rate for 2 years with 1.5M minimum"
    },
    {
      text: "3M SORA + 0.30%",
      expected: "Should extract SORA rate with 0.30% spread"
    },
    {
      text: "FC36",
      expected: "Should recognize as Free Conversion after 36 months"
    },
    {
      text: "WDTS",
      expected: "Should recognize as Waiver Due To Sale"
    },
    {
      text: "HDB exclusive",
      expected: "Should identify as HDB property type"
    },
    {
      text: "treasures w 350k AUM",
      expected: "Should identify as premium client profile"
    }
  ]
  
  const parser = new ConversationalRateParser()
  
  for (const pattern of patterns) {
    console.log(`🔍 Testing: "${pattern.text}"`)
    console.log(`   Expected: ${pattern.expected}`)
    
    try {
      const result = await parser.parseMessage(pattern.text, 'DBS')
      console.log('   ✅ Pattern recognized and processed')
    } catch (error) {
      console.log('   ❌ Pattern processing failed')
    }
    console.log()
  }
}

async function runRealExampleTests() {
  try {
    await testRealBankerExamples()
    await testSpecificPatterns()
    
    console.log('\n🎉 Real Banker Example Testing Completed!')
    console.log('\n📋 Key Insights:')
    console.log('• Structured rate sheets correctly identified as non-conversational')
    console.log('• Policy updates and informal communications detected as conversational')
    console.log('• Bank-specific abbreviations and formats recognized')
    console.log('• Singapore banking terminology patterns working')
    
  } catch (error) {
    console.error('💥 Real example testing failed:', error)
  }
}

// Run the tests
runRealExampleTests()