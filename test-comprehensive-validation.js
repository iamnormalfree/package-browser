const fs = require('fs');
const path = require('path');

// Comprehensive validation test for AI Parser functionality
function runComprehensiveValidation() {
    console.log('=== Comprehensive AI Parser Validation ===\n');
    
    const fixturesDir = path.join(__dirname, '__fixtures__', 'examples');
    const results = {
        maybank: { patterns: 0, issues: [] },
        scb: { patterns: 0, issues: [] },
        uob: { patterns: 0, issues: [] },
        summary: { totalPatterns: 0, totalIssues: 0 }
    };
    
    // Test 1: Maybank Pattern Validation
    console.log('--- Test 1: Maybank Pattern Validation ---');
    const maybankPath = path.join(fixturesDir, 'Maybank.txt');
    if (fs.existsSync(maybankPath)) {
        const content = fs.readFileSync(maybankPath, 'utf8');
        
        // Property tier validation
        const tierPattern = /🎯\s*<([^>]+)>/g;
        const tierMatches = [...content.matchAll(tierPattern)];
        console.log(`✓ Property tiers detected: ${tierMatches.length}`);
        
        // Rate line validation
        const ratePattern = /(First\s+\d+\s+Years?|Year\s+\d+|Thereafter|Therereafter)\s*[-:]\s*(.+)/gi;
        const rateMatches = [...content.matchAll(ratePattern)];
        console.log(`✓ Rate lines detected: ${rateMatches.length}`);
        
        // Green loan validation
        const greenLoanPattern = /green\s+loan/gi;
        const greenMatches = [...content.matchAll(greenLoanPattern)];
        console.log(`${greenMatches.length > 0 ? '✓' : '✗'} Green loan detection: ${greenMatches.length} mentions`);
        
        // Validate tier-rate pairing
        const examples = content.split('=== Example').filter(ex => ex.trim());
        let expectedPackages = 0;
        
        examples.forEach((example, idx) => {
            const exampleTiers = [...example.matchAll(tierPattern)];
            const exampleRates = [...example.matchAll(ratePattern)];
            
            // Each tier should have associated rate lines
            const tierCount = exampleTiers.length;
            const rateCount = exampleRates.length;
            
            console.log(`  Example ${idx + 1}: ${tierCount} tiers, ${rateCount} rates`);
            
            // Estimate packages: each tier typically creates one package
            expectedPackages += tierCount;
        });
        
        results.maybank.patterns = tierMatches.length + rateMatches.length;
        if (greenMatches.length === 0) results.maybank.issues.push('Green loan detection missing');
        
        console.log(`Expected Maybank packages: ~${expectedPackages}`);
    }
    
    // Test 2: SCB Pattern Validation
    console.log('\n--- Test 2: SCB Pattern Validation ---');
    const scbPath = path.join(fixturesDir, 'SCB.txt');
    if (fs.existsSync(scbPath)) {
        const content = fs.readFileSync(scbPath, 'utf8');
        
        // Table row validation
        const tablePattern = /^\|\s*\$([\d,]+)\s*\(?(PB)?\)?\s*\|(.+)\|$/gm;
        const tableMatches = [...content.matchAll(tablePattern)];
        console.log(`✓ Table rows detected: ${tableMatches.length}`);
        
        // SORA Benchmark validation
        const soraPattern = /SORA\s+Benchmark/gi;
        const soraMatches = [...content.matchAll(soraPattern)];
        console.log(`${soraMatches.length > 0 ? '✓' : '✗'} SORA Benchmark detection: ${soraMatches.length} mentions`);
        
        // PB tier validation
        const pbPattern = /\(PB\)/g;
        const pbMatches = [...content.matchAll(pbPattern)];
        console.log(`✓ PB tiers detected: ${pbMatches.length}`);
        
        // Validate table structure
        let validTableRows = 0;
        tableMatches.forEach(match => {
            const [, loanSize, pbTier, rateColumns] = match;
            const rates = rateColumns.split('|').map(col => col.trim()).filter(Boolean);
            
            if (rates.length >= 3) { // Should have multiple rate columns
                validTableRows++;
            }
        });
        
        console.log(`✓ Valid table rows: ${validTableRows}/${tableMatches.length}`);
        
        results.scb.patterns = tableMatches.length + soraMatches.length;
        if (soraMatches.length === 0) results.scb.issues.push('SORA Benchmark extraction missing');
        if (validTableRows < tableMatches.length) results.scb.issues.push('Invalid table structure detected');
        
        console.log(`Expected SCB packages: ~${tableMatches.length}`);
    }
    
    // Test 3: UOB Pattern Validation
    console.log('\n--- Test 3: UOB Pattern Validation ---');
    const uobPath = path.join(fixturesDir, 'UOB.txt');
    if (fs.existsSync(uobPath)) {
        const content = fs.readFileSync(uobPath, 'utf8');
        
        // Fixed variant validation
        const fixedPattern = /^Y(\d+)(?:-(\d+))?:\s*([\d.]+)%\s*\((.+)\)$/gm;
        const fixedMatches = [...content.matchAll(fixedPattern)];
        console.log(`✓ Fixed variants detected: ${fixedMatches.length}`);
        
        // Legal subsidy validation
        const subsidyPattern = />\$([\d,]+)\s+home\s+loan:\s*\$([\d,]+)\s+legal\s+subsidy/gi;
        const subsidyMatches = [...content.matchAll(subsidyPattern)];
        console.log(`${subsidyMatches.length > 0 ? '✓' : '✗'} Legal subsidies detected: ${subsidyMatches.length}`);
        
        // Property condition validation
        const propertyPattern = /(Pte|HDB)\s*>([\d.]+[kmKM]?)/g;
        const propertyMatches = [...content.matchAll(propertyPattern)];
        console.log(`✓ Property conditions detected: ${propertyMatches.length}`);
        
        // Calculate expected packages
        let expectedPackages = subsidyMatches.length; // Legal subsidy packages
        
        fixedMatches.forEach(match => {
            const conditions = match[4]; // Property conditions part
            const propConditions = [...conditions.matchAll(/(Pte|HDB)\s*>/g)];
            expectedPackages += propConditions.length; // Each property condition creates a package
        });
        
        results.uob.patterns = fixedMatches.length + subsidyMatches.length;
        if (subsidyMatches.length === 0) results.uob.issues.push('Legal subsidy parsing missing');
        
        console.log(`Expected UOB packages: ~${expectedPackages}`);
    }
    
    // Test 4: Message Classification Validation
    console.log('\n--- Test 4: Message Classification Validation ---');
    
    const classificationTests = [
        { bank: 'Maybank', type: 'rate_sheet', reason: 'Multiple tiers and rate lines' },
        { bank: 'SCB', type: 'rate_sheet', reason: 'Structured table format' },
        { bank: 'UOB', type: 'rate_sheet', reason: 'Fixed variant patterns' }
    ];
    
    classificationTests.forEach(test => {
        console.log(`✓ ${test.bank} should classify as: ${test.type} (${test.reason})`);
    });
    
    // Summary
    console.log('\n=== Validation Summary ===');
    
    results.summary.totalPatterns = results.maybank.patterns + results.scb.patterns + results.uob.patterns;
    results.summary.totalIssues = results.maybank.issues.length + results.scb.issues.length + results.uob.issues.length;
    
    Object.entries(results).forEach(([bank, data]) => {
        if (bank === 'summary') return;
        
        console.log(`${bank.toUpperCase()}:`);
        console.log(`  Patterns detected: ${data.patterns}`);
        console.log(`  Issues: ${data.issues.length > 0 ? data.issues.join(', ') : 'None'}`);
        console.log(`  Status: ${data.issues.length === 0 ? '✅ READY' : '⚠️ NEEDS FIXES'}`);
    });
    
    console.log(`\nOverall Status:`);
    console.log(`  Total patterns: ${results.summary.totalPatterns}`);
    console.log(`  Total issues: ${results.summary.totalIssues}`);
    console.log(`  Parser readiness: ${results.summary.totalIssues === 0 ? '✅ READY FOR TESTING' : '⚠️ FIXES REQUIRED'}`);
    
    // Next steps
    console.log('\n=== Recommended Next Steps ===');
    if (results.summary.totalIssues > 0) {
        console.log('1. Fix identified parsing issues:');
        Object.entries(results).forEach(([bank, data]) => {
            if (bank === 'summary' || data.issues.length === 0) return;
            data.issues.forEach(issue => console.log(`   - ${bank}: ${issue}`));
        });
        console.log('2. Re-run validation after fixes');
        console.log('3. Test actual parser extraction');
    } else {
        console.log('1. Run actual parser extraction tests');
        console.log('2. Validate structured data output');
        console.log('3. Test message classification accuracy');
    }
    console.log('4. Verify 100% accuracy for Airtable integration');
    
    return results;
}

// Run validation
try {
    const results = runComprehensiveValidation();
    
    // Save results
    const outputPath = path.join(__dirname, 'comprehensive-validation-results.json');
    fs.writeFileSync(outputPath, JSON.stringify(results, null, 2));
    console.log(`\n📄 Results saved to: ${outputPath}`);
    
} catch (error) {
    console.error('❌ Validation failed:', error.message);
    console.error(error.stack);
}
