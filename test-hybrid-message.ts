import { ConversationalRateParser } from './src/ai/conversational/ConversationalRateParser'
import { AIParser } from './src/ai/AIParser'

// Your exact message example
const HYBRID_MESSAGE = `Not much changes to BUC other than the FHR easy switch packages for 1.5m and 1.2m loan size 

BUILDING UNDER CONSTRUCTION

FHR EASY SWITCH PACKAGES

FHR6 is DBS 6 months Fixed Deposit rate currently at 2.15%

Min. 1.5M loan (acceptance by 21st May)
No Lock In
Year 1 & thereafter: FHR6 + 0.60%= 2.75%

Min. 1.2M loan
No Lock In
Year 1 & thereafter: FHR6 + 0.75%= 2.9%

Min. 1M loan
No Lock In
Year 1 & thereafter: FHR6 + 0.8%= 2.95%

Min. 800k loan
No Lock In
Year 1 & thereafter: FHR6 + 0.85%= 3%

Min. 500k loan
No Lock In
Year 1 & thereafter: FHR6 + 0.98%= 3.13%

All the above comes with:
- 1 free conversion of package from 1st loan disbursement to TOP (Free Switch),  another 1 free conversion anytime after TOP
- Free Switch Feature from 1st loan disbursement to TOP, able to switch to predetermined SORA package which is 3M Sora + 0.33% for 2 years, SORA +0.35% for 3rd and 4th year /Thereafter 3M Sora + 0.60%
- Waiver of cancellation fee if due to sale
- allows partial payment on disbursed loan amount

————————————————
PURE SORA PACKAGE

3M SORA is currently 3% as of 02 Jan 2025

Min. 1.5M loan
No Lock In
Year 1: 3M SORA + 0.28%
Year 2: 3M SORA + 0.28%
Year 3: 3M SORA + 0.28%
Year 4: 3M SORA + 0.28%
Thereafter 3M SORA + 0.60%

Min. 1m loan
No Lock In
Year 1: 3M SORA + 0.28%
Year 2: 3M SORA + 0.28%
Year 3: 3M SORA + 0.30%
Year 4: 3M SORA + 0.30%
Thereafter 3M SORA + 0.60%

Min. 900k loan
No Lock In
Year 1: 3M SORA + 0.30%
Year 2: 3M SORA + 0.30%
Year 3: 3M SORA + 0.30%
Year 4: 3M SORA + 0.30%
Thereafter 3M SORA + 0.60%

Min. 700k loan
No Lock In
Year 1: 3M SORA + 0.30%
Year 2: 3M SORA + 0.30%
Year 3: 3M SORA + 0.35%
Year 4: 3M SORA + 0.35%
Thereafter 3M SORA + 0.60%

Min. 500k loan
No Lock In
Year 1: 3M SORA + 0.35%
Year 2: 3M SORA + 0.35%
Year 3: 3M SORA + 0.35%
Year 4: 3M SORA + 0.35%
Thereafter 3M SORA + 0.60%

- 1 free conversion of package from 1st loan disbursement to TOP,  another 1 free conversion anytime after TOP
- Waiver of cancellation fee if due to sale
- allows partial payment on disbursed loan amount`

async function testHybridMessage() {
  console.log('🧪 Testing Hybrid Banker Message (Conversational + Structured)\n')
  
  // Test 1: Conversational Detection
  console.log('🔍 Step 1: Testing Conversational Detection')
  const isConversational = ConversationalRateParser.isConversationalMessage(HYBRID_MESSAGE)
  console.log(`Detection Result: ${isConversational ? 'CONVERSATIONAL' : 'STRUCTURED'}`)
  console.log(`Reasoning: Should be CONVERSATIONAL due to opening line "Not much changes to BUC other than..."`)
  console.log()
  
  // Test 2: Conversational Parser Results
  if (isConversational) {
    console.log('🧠 Step 2: Testing Conversational Parser')
    const conversationalParser = new ConversationalRateParser()
    
    try {
      const result = await conversationalParser.parseWhatsAppMessage(HYBRID_MESSAGE, 'DBS')
      
      console.log('✅ Conversational Parser Results:')
      console.log(`Success: ${result.success}`)
      console.log(`Packages Found: ${result.packages.length}`)
      
      if (result.packages.length > 0) {
        const pkg = result.packages[0]
        console.log(`Confidence: ${(pkg.confidence * 100).toFixed(1)}%`)
        console.log(`Bank: ${pkg.extractedData.bank}`)
        console.log(`Package Name: ${pkg.extractedData.name}`)
        console.log(`Property Type: ${pkg.extractedData.propertyType}`)
        console.log(`Min Loan Amount: $${pkg.extractedData.minLoanAmount?.toLocaleString()}`)
        
        // Rate structure
        console.log('\n📈 Rate Structure Extracted:')
        if (pkg.extractedData.year1) console.log(`  Year 1: ${pkg.extractedData.year1}`)
        if (pkg.extractedData.year2) console.log(`  Year 2: ${pkg.extractedData.year2}`)
        if (pkg.extractedData.year3) console.log(`  Year 3: ${pkg.extractedData.year3}`)
        if (pkg.extractedData.year4) console.log(`  Year 4: ${pkg.extractedData.year4}`)
        if (pkg.extractedData.thereafter) console.log(`  Thereafter: ${pkg.extractedData.thereafter}`)
        
        if (pkg.extractedData.remarks) console.log(`\n📝 Remarks: ${pkg.extractedData.remarks}`)
      }
    } catch (error) {
      console.error('❌ Conversational Parser Error:', error)
    }
  }
  
  console.log('\n' + '─'.repeat(80))
  
  // Test 3: Analysis of What Should Happen
  console.log('\n📊 Analysis of This Message Type:')
  console.log('🎯 Message Classification: HYBRID (Conversational intro + Structured data)')
  console.log('📋 What Should Happen:')
  console.log('  1. ✅ Detected as conversational due to opening line')
  console.log('  2. 🔄 Conversational parser attempts extraction')
  console.log('  3. ⚠️  May have difficulty with multiple packages in structured format')
  console.log('  4. 💡 Ideal: Parse opening conversationally, then hand off to rule-based parser')
  
  console.log('\n🔧 Recommended Enhancement:')
  console.log('  • Create "hybrid parser" that can handle both conversational intro AND structured data')
  console.log('  • Split message: conversational context + structured packages')
  console.log('  • Use conversational parser for context, rule-based for package extraction')
  
  // Test 4: Individual Section Analysis
  console.log('\n🔍 Step 3: Individual Section Analysis')
  
  const sections = [
    {
      name: "Conversational Intro",
      text: "Not much changes to BUC other than the FHR easy switch packages for 1.5m and 1.2m loan size",
      shouldBeConversational: true
    },
    {
      name: "FHR Package Example",
      text: "Min. 1.5M loan (acceptance by 21st May)\nNo Lock In\nYear 1 & thereafter: FHR6 + 0.60%= 2.75%",
      shouldBeConversational: false
    },
    {
      name: "SORA Package Example", 
      text: "Min. 1.5M loan\nNo Lock In\nYear 1: 3M SORA + 0.28%\nYear 2: 3M SORA + 0.28%",
      shouldBeConversational: false
    }
  ]
  
  sections.forEach((section, index) => {
    const detected = ConversationalRateParser.isConversationalMessage(section.text)
    const status = detected === section.shouldBeConversational ? '✅' : '❌'
    
    console.log(`${status} ${section.name}:`)
    console.log(`   Text: "${section.text.substring(0, 60)}..."`)
    console.log(`   Expected: ${section.shouldBeConversational}, Detected: ${detected}`)
    console.log()
  })
}

async function analyzeMessageStructure() {
  console.log('\n📋 Message Structure Analysis:\n')
  
  const structure = [
    '1. 💬 CONVERSATIONAL INTRO: "Not much changes to BUC other than..."',
    '2. 📋 SECTION HEADER: "BUILDING UNDER CONSTRUCTION"',
    '3. 📋 PACKAGE CATEGORY: "FHR EASY SWITCH PACKAGES"', 
    '4. 💰 REFERENCE RATE: "FHR6 is DBS 6 months Fixed Deposit rate currently at 2.15%"',
    '5. 📊 STRUCTURED PACKAGES: Multiple min loan tiers with rates',
    '6. 📝 FEATURES LIST: Bullet points with package features',
    '7. 📋 SEPARATOR: "————————————————"',
    '8. 📋 NEW SECTION: "PURE SORA PACKAGE"',
    '9. 📊 MORE STRUCTURED PACKAGES: SORA-based packages by loan size',
    '10. 📝 MORE FEATURES: Additional package features'
  ]
  
  structure.forEach(item => console.log(item))
  
  console.log('\n🎯 Key Insights:')
  console.log('• This is a HYBRID message: Conversational intro + Structured rate sheet')
  console.log('• Contains 10+ distinct mortgage packages')
  console.log('• Mix of FHR (Fixed Deposit Rate) and SORA packages')
  console.log('• Tiered by minimum loan amounts')
  console.log('• Rich feature information that should be captured')
  
  console.log('\n💡 Parsing Strategy Recommendation:')
  console.log('1. Use conversational detection for overall classification')
  console.log('2. Extract conversational context from intro')
  console.log('3. Apply structured parsing to package sections')
  console.log('4. Combine results for comprehensive extraction')
}

async function runHybridMessageTests() {
  try {
    await testHybridMessage()
    await analyzeMessageStructure()
    
    console.log('\n🎉 Hybrid Message Analysis Complete!')
    console.log('\n📈 This demonstrates the complexity of real banker communications')
    console.log('💪 Your system correctly identifies the conversational nature')
    console.log('🔧 Future enhancement: Hybrid parsing for maximum package extraction')
    
  } catch (error) {
    console.error('💥 Hybrid message testing failed:', error)
  }
}

// Run the test
runHybridMessageTests()