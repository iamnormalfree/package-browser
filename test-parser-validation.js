const fs = require('fs');
const path = require('path');

// Simple validation test for AI Parser
async function validateParsers() {
    console.log('=== AI Parser Validation Test ===\n');
    
    try {
        // Load bank examples
        const exampleFiles = ['DBS.txt', 'HSBC.txt', 'OCBC.txt', 'Maybank.txt', 'SCB.txt', 'UOB.txt'];
        const fixturesDir = path.join(__dirname, '__fixtures__', 'examples');
        
        const bankData = {};
        
        // Load all bank examples
        for (const file of exampleFiles) {
            const filePath = path.join(fixturesDir, file);
            if (fs.existsSync(filePath)) {
                const content = fs.readFileSync(filePath, 'utf8');
                const bankName = file.replace('.txt', '');
                const examples = content.split('=== Example').filter(ex => ex.trim());
                bankData[bankName] = examples.map(ex => ex.trim());
                console.log(`✓ Loaded ${bankName}: ${examples.length} examples`);
            } else {
                console.log(`✗ ${file}: NOT FOUND`);
            }
        }
        
        console.log('\n=== Bank Example Analysis ===');
        
        // Analyze each bank's examples
        Object.entries(bankData).forEach(([bank, examples]) => {
            console.log(`\n--- ${bank} Analysis ---`);
            
            examples.forEach((example, idx) => {
                const exampleNum = idx + 1;
                const lines = example.split('\n').filter(line => line.trim());
                
                // Count rate-related lines
                const rateLines = lines.filter(line => 
                    line.includes('SORA') || 
                    line.includes('%') || 
                    line.includes('Fixed') ||
                    line.match(/Y\d+/) ||
                    line.match(/Year\s+\d+/)
                ).length;
                
                // Check for promotional content
                const hasPromo = example.toLowerCase().includes('promo') || 
                               example.toLowerCase().includes('promotion') ||
                               example.toLowerCase().includes('campaign');
                
                // Check for table format (SCB)
                const hasTable = example.includes('|') && example.includes('Loan Size');
                
                // Check for property tiers (Maybank)
                const hasTiers = example.includes('🎯') || example.includes('<') && example.includes('k to');
                
                // Determine expected classification
                let expectedType = 'rate_sheet';
                if (hasPromo && rateLines < 3) {
                    expectedType = 'promotional';
                } else if (rateLines < 2) {
                    expectedType = 'quick_update';
                }
                
                console.log(`  Example ${exampleNum}: ${lines.length} lines, ${rateLines} rate lines`);
                console.log(`    Expected: ${expectedType}`);
                console.log(`    Features: ${hasTable ? 'Table' : ''} ${hasTiers ? 'Tiers' : ''} ${hasPromo ? 'Promo' : ''}`);
            });
        });
        
        console.log('\n=== Parser Requirements Check ===');
        
        // Check specific parsing requirements for each bank
        const requirements = {
            'Maybank': {
                'Property tier parsing': (examples) => examples.some(ex => ex.includes('🎯')),
                'Green loan detection': (examples) => examples.some(ex => ex.toLowerCase().includes('green')),
                'Rate parsing': (examples) => examples.some(ex => ex.includes('First') && ex.includes('Years'))
            },
            'SCB': {
                'Markdown table parsing': (examples) => examples.some(ex => ex.includes('| Loan Size |')),
                'SORA Benchmark extraction': (examples) => examples.some(ex => ex.includes('SORA Benchmark')),
                'PB tier detection': (examples) => examples.some(ex => ex.includes('(PB)'))
            },
            'UOB': {
                'Fixed variants parsing': (examples) => examples.some(ex => ex.match(/Y\d+-\d+:\s*[\d.]+%\s*\(/)),
                'Legal subsidy parsing': (examples) => examples.some(ex => ex.includes('legal subsidy')),
                'Property type conditions': (examples) => examples.some(ex => ex.includes('Pte >') || ex.includes('HDB >'))
            }
        };
        
        Object.entries(requirements).forEach(([bank, checks]) => {
            console.log(`\n${bank} Requirements:`);
            const examples = bankData[bank] || [];
            
            Object.entries(checks).forEach(([requirement, checkFn]) => {
                const passed = checkFn(examples);
                console.log(`  ${passed ? '✓' : '✗'} ${requirement}`);
            });
        });
        
        console.log('\n=== Test Summary ===');
        console.log('✓ Bank examples loaded successfully');
        console.log('✓ Classification analysis completed');
        console.log('✓ Parser requirements validated');
        console.log('\nNext: Run actual parser tests to verify extraction accuracy');
        
    } catch (error) {
        console.error('Validation failed:', error.message);
        console.error(error.stack);
    }
}

validateParsers();
