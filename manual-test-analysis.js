// Manual analysis of parser patterns and expected results
const fs = require('fs');
const path = require('path');

function analyzeParserPatterns() {
    console.log('=== AI Parser Pattern Analysis ===\n');
    
    const fixturesDir = path.join(__dirname, '__fixtures__', 'examples');
    const analysis = {};
    
    // Analyze Maybank patterns
    console.log('--- Maybank Analysis ---');
    const maybankPath = path.join(fixturesDir, 'Maybank.txt');
    if (fs.existsSync(maybankPath)) {
        const content = fs.readFileSync(maybankPath, 'utf8');
        
        // Property tier patterns: 🎯 <200k to 399k>
        const tierMatches = content.match(/🎯\s*<([^>]+)>/g) || [];
        console.log(`Property tiers found: ${tierMatches.length}`);
        
        // Rate patterns: First 2 Years - 2.30% [Fixed]
        const rateMatches = content.match(/(First\s+\d+\s+Years?|Thereafter)\s*-\s*(.+)/gi) || [];
        console.log(`Rate lines found: ${rateMatches.length}`);
        
        // Green loan detection
        const greenLoanMatches = content.match(/green\s+loan/gi) || [];
        console.log(`Green loan mentions: ${greenLoanMatches.length}`);
        
        // Expected packages calculation
        const examples = content.split('=== Example').filter(ex => ex.trim());
        let expectedPackages = 0;
        
        examples.forEach((example, idx) => {
            const exampleTiers = (example.match(/🎯\s*<([^>]+)>/g) || []).length;
            const exampleRates = (example.match(/(First\s+\d+\s+Years?|Thereafter)/gi) || []).length;
            // Each tier typically has 2 rate lines (First X Years + Thereafter)
            const tierPackages = Math.floor(exampleRates / 2);
            expectedPackages += tierPackages;
            console.log(`  Example ${idx + 1}: ${exampleTiers} tiers, ${exampleRates} rates → ~${tierPackages} packages`);
        });
        
        analysis.maybank = {
            tiers: tierMatches.length,
            rates: rateMatches.length,
            greenLoan: greenLoanMatches.length > 0,
            expectedPackages,
            status: 'NEEDS_VALIDATION'
        };
    }
    
    // Analyze SCB patterns
    console.log('\n--- SCB Analysis ---');
    const scbPath = path.join(fixturesDir, 'SCB.txt');
    if (fs.existsSync(scbPath)) {
        const content = fs.readFileSync(scbPath, 'utf8');
        
        // Table row patterns: | $500,000 (PB) | SORA Benchmark + 0.60% |
        const tableMatches = content.match(/^\|\s*\$([\d,]+)\s*\(?(PB)?\)?\s*\|(.+)\|$/gm) || [];
        console.log(`Table rows found: ${tableMatches.length}`);
        
        // SORA Benchmark detection
        const soraBenchmarkMatches = content.match(/SORA\s+Benchmark/gi) || [];
        console.log(`SORA Benchmark mentions: ${soraBenchmarkMatches.length}`);
        
        // PB tier detection
        const pbMatches = content.match(/\(PB\)/g) || [];
        console.log(`PB tiers found: ${pbMatches.length}`);
        
        // Expected packages = table rows with loan amounts
        const expectedPackages = tableMatches.length;
        console.log(`Expected packages: ${expectedPackages}`);
        
        analysis.scb = {
            tableRows: tableMatches.length,
            soraBenchmark: soraBenchmarkMatches.length > 0,
            pbTiers: pbMatches.length,
            expectedPackages,
            status: 'NEEDS_VALIDATION'
        };
    }
    
    // Analyze UOB patterns
    console.log('\n--- UOB Analysis ---');
    const uobPath = path.join(fixturesDir, 'UOB.txt');
    if (fs.existsSync(uobPath)) {
        const content = fs.readFileSync(uobPath, 'utf8');
        
        // Fixed variant patterns: Y1-3: 2.30% (Pte >500k / HDB >500k)
        const fixedMatches = content.match(/^Y(\d+)(?:-(\d+))?:\s*([\d.]+)%\s*\((.+)\)$/gm) || [];
        console.log(`Fixed variants found: ${fixedMatches.length}`);
        
        // Legal subsidy patterns: >$500,000 home loan: $2,000 legal subsidy
        const subsidyMatches = content.match(/>\$([\d,]+)\s+home\s+loan:\s*\$([\d,]+)\s+legal\s+subsidy/gi) || [];
        console.log(`Legal subsidies found: ${subsidyMatches.length}`);
        
        // Property condition patterns: Pte >500k / HDB >500k
        const propertyMatches = content.match(/(Pte|HDB)\s*>([\d.]+[kmKM]?)/g) || [];
        console.log(`Property conditions found: ${propertyMatches.length}`);
        
        // Calculate expected packages
        let expectedPackages = subsidyMatches.length; // Legal subsidy packages
        
        // For fixed variants, count property type splits
        fixedMatches.forEach(match => {
            const conditions = match.match(/\((.+)\)$/)[1];
            const propCount = (conditions.match(/(Pte|HDB)\s*>/g) || []).length;
            expectedPackages += propCount;
        });
        
        console.log(`Expected packages: ${expectedPackages}`);
        
        analysis.uob = {
            fixedVariants: fixedMatches.length,
            legalSubsidies: subsidyMatches.length,
            propertyConditions: propertyMatches.length,
            expectedPackages,
            status: 'NEEDS_VALIDATION'
        };
    }
    
    // Summary and recommendations
    console.log('\n=== Analysis Summary ===');
    Object.entries(analysis).forEach(([bank, data]) => {
        console.log(`${bank.toUpperCase()}:`);
        console.log(`  Expected packages: ${data.expectedPackages}`);
        console.log(`  Status: ${data.status}`);
        
        // Bank-specific recommendations
        if (bank === 'maybank') {
            console.log(`  Key features: ${data.tiers} tiers, ${data.rates} rates, green loan: ${data.greenLoan}`);
            if (!data.greenLoan) console.log(`  ⚠ Missing green loan detection`);
        } else if (bank === 'scb') {
            console.log(`  Key features: ${data.tableRows} table rows, SORA Benchmark: ${data.soraBenchmark}, ${data.pbTiers} PB tiers`);
            if (!data.soraBenchmark) console.log(`  ⚠ Missing SORA Benchmark extraction`);
        } else if (bank === 'uob') {
            console.log(`  Key features: ${data.fixedVariants} fixed variants, ${data.legalSubsidies} subsidies`);
            if (data.legalSubsidies === 0) console.log(`  ⚠ Missing legal subsidy parsing`);
        }
    });
    
    console.log('\n=== Next Steps ===');
    console.log('1. Validate actual parser extraction against expected package counts');
    console.log('2. Fix any parsing gaps identified in the analysis');
    console.log('3. Test message classification accuracy');
    console.log('4. Verify structured data format for Airtable integration');
    
    return analysis;
}

// Run analysis
try {
    const results = analyzeParserPatterns();
    
    // Write results to file for reference
    const outputPath = path.join(__dirname, 'parser-analysis-results.json');
    fs.writeFileSync(outputPath, JSON.stringify(results, null, 2));
    console.log(`\nResults saved to: ${outputPath}`);
    
} catch (error) {
    console.error('Analysis failed:', error.message);
}
