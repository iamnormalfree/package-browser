const fs = require('fs');
const path = require('path');

// Manual validation of parser patterns against bank examples
function validateCurrentParsers() {
    console.log('=== Current Parser Validation ===\n');
    
    const results = {
        maybank: { total: 0, issues: [] },
        scb: { total: 0, issues: [] },
        uob: { total: 0, issues: [] }
    };
    
    // Load bank examples
    const fixturesDir = path.join(__dirname, '__fixtures__', 'examples');
    
    // Validate Maybank parsing
    console.log('--- Maybank Parser Validation ---');
    const maybankPath = path.join(fixturesDir, 'Maybank.txt');
    if (fs.existsSync(maybankPath)) {
        const content = fs.readFileSync(maybankPath, 'utf8');
        
        // Check property tier parsing: "🎯 <200k to 399k>"
        const tierMatches = content.match(/🎯\s*<([^>]+)>/g) || [];
        console.log(`✓ Property tiers found: ${tierMatches.length}`);
        tierMatches.forEach(tier => console.log(`  - ${tier}`));
        
        // Check rate parsing: "First 2 Years - 2.30% [Fixed]"
        const rateMatches = content.match(/(First\s+\d+\s+Years?|Thereafter)\s*-\s*(.+)/gi) || [];
        console.log(`✓ Rate lines found: ${rateMatches.length}`);
        rateMatches.slice(0, 3).forEach(rate => console.log(`  - ${rate}`));
        
        // Check green loan detection
        const greenLoan = content.toLowerCase().includes('green loan');
        console.log(`${greenLoan ? '✓' : '✗'} Green loan detection: ${greenLoan}`);
        
        results.maybank.total = tierMatches.length + rateMatches.length;
        if (!greenLoan) results.maybank.issues.push('Green loan detection missing');
    }
    
    // Validate SCB parsing
    console.log('\n--- SCB Parser Validation ---');
    const scbPath = path.join(fixturesDir, 'SCB.txt');
    if (fs.existsSync(scbPath)) {
        const content = fs.readFileSync(scbPath, 'utf8');
        
        // Check markdown table parsing: "| $500,000 (PB) | SORA Benchmark + 0.60% |"
        const tableMatches = content.match(/^\|\s*\$([\d,]+)\s*\(?(PB)?\)?\s*\|(.+)\|$/gm) || [];
        console.log(`✓ Table rows found: ${tableMatches.length}`);
        tableMatches.slice(0, 3).forEach(row => console.log(`  - ${row.trim()}`));
        
        // Check SORA Benchmark extraction
        const soraBenchmark = content.includes('SORA Benchmark');
        console.log(`${soraBenchmark ? '✓' : '✗'} SORA Benchmark detection: ${soraBenchmark}`);
        
        // Check PB tier detection
        const pbTiers = content.match(/\(PB\)/g) || [];
        console.log(`✓ PB tiers found: ${pbTiers.length}`);
        
        results.scb.total = tableMatches.length;
        if (!soraBenchmark) results.scb.issues.push('SORA Benchmark extraction missing');
    }
    
    // Validate UOB parsing
    console.log('\n--- UOB Parser Validation ---');
    const uobPath = path.join(fixturesDir, 'UOB.txt');
    if (fs.existsSync(uobPath)) {
        const content = fs.readFileSync(uobPath, 'utf8');
        
        // Check Fixed variants parsing: "Y1-3: 2.30% (Pte >500k / HDB >500k)"
        const fixedMatches = content.match(/^Y(\d+)(?:-(\d+))?:\s*([\d.]+)%\s*\((.+)\)$/gm) || [];
        console.log(`✓ Fixed variants found: ${fixedMatches.length}`);
        fixedMatches.slice(0, 3).forEach(variant => console.log(`  - ${variant.trim()}`));
        
        // Check legal subsidy parsing: ">$500,000 home loan: $2,000 legal subsidy"
        const subsidyMatches = content.match(/>\$([\d,]+)\s+home\s+loan:\s*\$([\d,]+)\s+legal\s+subsidy/gi) || [];
        console.log(`✓ Legal subsidies found: ${subsidyMatches.length}`);
        subsidyMatches.forEach(subsidy => console.log(`  - ${subsidy.trim()}`));
        
        // Check property type conditions: "Pte >500k / HDB >500k"
        const propertyConditions = content.match(/(Pte|HDB)\s*>([\d.]+[kmKM]?)/g) || [];
        console.log(`✓ Property conditions found: ${propertyConditions.length}`);
        
        results.uob.total = fixedMatches.length + subsidyMatches.length;
        if (subsidyMatches.length === 0) results.uob.issues.push('Legal subsidy parsing missing');
    }
    
    // Summary
    console.log('\n=== Validation Summary ===');
    Object.entries(results).forEach(([bank, result]) => {
        console.log(`${bank.toUpperCase()}:`);
        console.log(`  Total patterns: ${result.total}`);
        console.log(`  Issues: ${result.issues.length > 0 ? result.issues.join(', ') : 'None'}`);
        console.log(`  Status: ${result.issues.length === 0 ? '✓ READY' : '⚠ NEEDS FIXES'}`);
    });
    
    // Next steps
    console.log('\n=== Next Steps ===');
    console.log('1. Run actual parser tests to verify extraction accuracy');
    console.log('2. Fix identified parsing issues');
    console.log('3. Validate structured data output for Airtable');
    console.log('4. Test message classification accuracy');
    
    return results;
}

// Run validation
try {
    validateCurrentParsers();
} catch (error) {
    console.error('Validation failed:', error.message);
}
