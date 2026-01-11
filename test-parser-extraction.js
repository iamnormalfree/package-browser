// Direct parser extraction test using CommonJS
const fs = require('fs');
const path = require('path');

// Mock the required modules for testing
const mockTypes = {
    buildCanonicalKey: (pkg) => `${pkg.bankName}|${pkg.packageName}|${pkg.minLoanAmount || 0}`,
    formatRemarks: (features) => features.join('; '),
    formatLegalBlock: (legal) => legal.join('; ')
};

// Simplified RuleBasedParser test implementation
class TestRuleBasedParser {
    parseAmountToNumber(amount) {
        if (typeof amount === 'string') {
            const cleanAmount = amount.toLowerCase().replace(/[,$]/g, '');
            if (cleanAmount.includes('m')) {
                return parseFloat(cleanAmount) * 1_000_000;
            } else if (cleanAmount.includes('k')) {
                return parseFloat(cleanAmount) * 1_000;
            }
            return parseFloat(cleanAmount) || 0;
        }
        return amount || 0;
    }

    formatRate(rate) {
        const numRate = parseFloat(rate);
        if (numRate < 1 && numRate > 0) {
            return numRate.toFixed(2).replace(/\.?0+$/, '') + '%';
        }
        return rate + '%';
    }

    testMaybankParsing(text) {
        console.log('\n=== Maybank Parser Test ===');
        const results = [];
        const lines = text.split('\n').map(l => l.trim()).filter(Boolean);
        
        let currentTier = null;
        let currentMinLoan = 0;
        
        for (const line of lines) {
            // Property tier parsing
            const tierMatch = line.match(/🎯\s*<([^>]+)>/);
            if (tierMatch) {
                currentTier = tierMatch[1];
                const rangeMatch = currentTier.match(/(\d+)k?\s*(?:to|-)\s*(\d+)k?/i) || 
                                 currentTier.match(/(\d+)k?\s*&?\s*Above/i);
                if (rangeMatch) {
                    currentMinLoan = this.parseAmountToNumber(rangeMatch[1] + 'k');
                }
                console.log(`✓ Tier detected: ${currentTier} (minLoan: ${currentMinLoan})`);
                continue;
            }
            
            // Rate parsing
            const rateMatch = line.match(/^(First\s+\d+\s+Years?|Thereafter)\s*-\s*(.+)$/i);
            if (rateMatch && currentTier) {
                const [, period, rateInfo] = rateMatch;
                const pkg = {
                    bankName: 'Maybank',
                    packageName: `Maybank ${currentTier}`,
                    minLoanAmount: currentMinLoan,
                    propertyType: ['HDB', 'Private']
                };
                
                if (period.toLowerCase().includes('first')) {
                    const yearsMatch = period.match(/\d+/);
                    const years = yearsMatch ? parseInt(yearsMatch[0]) : 2;
                    
                    if (rateInfo.includes('Fixed')) {
                        const rateMatch = rateInfo.match(/([\d.]+)%/);
                        if (rateMatch) {
                            pkg.year1InterestType = 'Fixed';
                            pkg.year1Interest = parseFloat(rateMatch[1]);
                            if (years > 1) {
                                pkg.year2InterestType = 'Fixed';
                                pkg.year2Interest = parseFloat(rateMatch[1]);
                            }
                        }
                    } else if (rateInfo.includes('SORA')) {
                        pkg.year1InterestType = rateInfo.trim();
                        pkg.year1Interest = 0;
                        if (years > 1) {
                            pkg.year2InterestType = rateInfo.trim();
                            pkg.year2Interest = 0;
                        }
                    }
                } else if (period.toLowerCase().includes('thereafter')) {
                    pkg.thereafterInterestType = rateInfo.trim();
                    pkg.thereafterInterest = 0;
                }
                
                results.push(pkg);
                console.log(`✓ Package: ${pkg.packageName} - ${period}: ${rateInfo}`);
            }
        }
        
        return results;
    }

    testSCBParsing(text) {
        console.log('\n=== SCB Parser Test ===');
        const results = [];
        const lines = text.split('\n').map(l => l.trim()).filter(Boolean);
        
        for (const line of lines) {
            const tableMatch = line.match(/^\|\s*\$([\d,]+)\s*\(?(PB)?\)?\s*\|(.+)\|$/);
            if (tableMatch) {
                const [, loanSize, pbTier, rateColumns] = tableMatch;
                const minLoan = this.parseAmountToNumber(loanSize.replace(/,/g, ''));
                const isPB = !!pbTier;
                
                const rates = rateColumns.split('|').map(col => col.trim()).filter(Boolean);
                
                const pkg = {
                    bankName: 'SCB',
                    packageName: `SCB Package >${loanSize}${isPB ? ' (PB)' : ''}`,
                    minLoanAmount: minLoan,
                    propertyType: ['HDB', 'Private'],
                    lockInPeriod: 2
                };
                
                rates.forEach((rate, idx) => {
                    const yr = idx + 1;
                    if (rate.includes('SORA Benchmark')) {
                        const spreadMatch = rate.match(/([\d.]+)%/);
                        if (spreadMatch) {
                            pkg[`year${yr}InterestType`] = `SORA Benchmark + ${spreadMatch[1]}%`;
                            pkg[`year${yr}Interest`] = 0;
                        }
                    } else if (rate.includes('Fixed')) {
                        const rateMatch = rate.match(/([\d.]+)%/);
                        if (rateMatch) {
                            pkg[`year${yr}InterestType`] = 'Fixed';
                            pkg[`year${yr}Interest`] = parseFloat(rateMatch[1]);
                        }
                    }
                });
                
                results.push(pkg);
                console.log(`✓ Package: ${pkg.packageName} - ${rates.length} rate columns`);
            }
        }
        
        return results;
    }

    testUOBParsing(text) {
        console.log('\n=== UOB Parser Test ===');
        const results = [];
        const lines = text.split('\n').map(l => l.trim()).filter(Boolean);
        
        for (const line of lines) {
            // Fixed variants parsing
            const fixedMatch = line.match(/^Y(\d+)(?:-(\d+))?:\s*([\d.]+)%\s*\((.+)\)$/);
            if (fixedMatch) {
                const [, startYear, endYear, rate, conditions] = fixedMatch;
                const startYr = parseInt(startYear);
                const endYr = endYear ? parseInt(endYear) : startYr;
                const rateValue = parseFloat(rate);
                
                const propertyMatches = conditions.match(/(Pte|HDB)\s*>([\d.]+[kmKM]?)/g) || [];
                
                propertyMatches.forEach(propMatch => {
                    const [, propType, amount] = propMatch.match(/(Pte|HDB)\s*>([\d.]+[kmKM]?)/) || [];
                    const minLoan = this.parseAmountToNumber(amount);
                    const propertyType = propType === 'Pte' ? 'Private' : 'HDB';
                    
                    const pkg = {
                        bankName: 'UOB',
                        packageName: `UOB Fixed - ${propertyType} >${amount.toUpperCase()}`,
                        lockInPeriod: endYr,
                        minLoanAmount: minLoan,
                        propertyType: [propertyType]
                    };
                    
                    for (let yr = startYr; yr <= endYr; yr++) {
                        pkg[`year${yr}InterestType`] = 'Fixed';
                        pkg[`year${yr}Interest`] = rateValue;
                    }
                    
                    results.push(pkg);
                    console.log(`✓ Package: ${pkg.packageName} - Y${startYr}${endYear ? `-${endYr}` : ''}: ${rate}%`);
                });
            }
            
            // Legal subsidy parsing
            const subsidyMatch = line.match(/>\$([\d,]+)\s+home\s+loan:\s*\$([\d,]+)\s+legal\s+subsidy/i);
            if (subsidyMatch) {
                const [, loanAmount, subsidyAmount] = subsidyMatch;
                const minLoan = this.parseAmountToNumber(loanAmount.replace(/,/g, ''));
                
                const pkg = {
                    bankName: 'UOB',
                    packageName: `UOB Legal Subsidy >${loanAmount}`,
                    lockInPeriod: 0,
                    minLoanAmount: minLoan,
                    propertyType: ['HDB', 'Private'],
                    legalSubsidy: true,
                    subsidies: `Legal subsidy: $${subsidyAmount}`
                };
                
                results.push(pkg);
                console.log(`✓ Subsidy: ${pkg.packageName} - $${subsidyAmount}`);
            }
        }
        
        return results;
    }
}

// Main test function
async function testParserExtraction() {
    console.log('=== AI Parser Extraction Test ===');
    
    const parser = new TestRuleBasedParser();
    const fixturesDir = path.join(__dirname, '__fixtures__', 'examples');
    const results = {};
    
    // Test Maybank
    const maybankPath = path.join(fixturesDir, 'Maybank.txt');
    if (fs.existsSync(maybankPath)) {
        const content = fs.readFileSync(maybankPath, 'utf8');
        const examples = content.split('=== Example').filter(ex => ex.trim());
        
        results.maybank = [];
        examples.forEach((example, idx) => {
            console.log(`\n--- Maybank Example ${idx + 1} ---`);
            const packages = parser.testMaybankParsing(example);
            results.maybank.push(...packages);
        });
    }
    
    // Test SCB
    const scbPath = path.join(fixturesDir, 'SCB.txt');
    if (fs.existsSync(scbPath)) {
        const content = fs.readFileSync(scbPath, 'utf8');
        const examples = content.split('=== Example').filter(ex => ex.trim());
        
        results.scb = [];
        examples.forEach((example, idx) => {
            console.log(`\n--- SCB Example ${idx + 1} ---`);
            const packages = parser.testSCBParsing(example);
            results.scb.push(...packages);
        });
    }
    
    // Test UOB
    const uobPath = path.join(fixturesDir, 'UOB.txt');
    if (fs.existsSync(uobPath)) {
        const content = fs.readFileSync(uobPath, 'utf8');
        const examples = content.split('=== Example').filter(ex => ex.trim());
        
        results.uob = [];
        examples.forEach((example, idx) => {
            console.log(`\n--- UOB Example ${idx + 1} ---`);
            const packages = parser.testUOBParsing(example);
            results.uob.push(...packages);
        });
    }
    
    // Summary
    console.log('\n=== Extraction Summary ===');
    Object.entries(results).forEach(([bank, packages]) => {
        console.log(`${bank.toUpperCase()}: ${packages.length} packages extracted`);
        packages.forEach((pkg, idx) => {
            console.log(`  ${idx + 1}. ${pkg.packageName} (min: ${pkg.minLoanAmount})`);
        });
    });
    
    return results;
}

// Run the test
testParserExtraction().catch(console.error);
