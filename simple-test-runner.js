const fs = require('fs');
const path = require('path');

// Simple test to check if we can load and run basic parsing
async function runSimpleTest() {
    try {
        console.log('=== AI Parser Simple Test ===');
        
        // Check if example files exist
        const exampleFiles = ['DBS.txt', 'HSBC.txt', 'OCBC.txt', 'Maybank.txt', 'SCB.txt', 'UOB.txt'];
        const fixturesDir = path.join(__dirname, '__fixtures__', 'examples');
        
        console.log('\n1. Checking example files...');
        for (const file of exampleFiles) {
            const filePath = path.join(fixturesDir, file);
            if (fs.existsSync(filePath)) {
                const content = fs.readFileSync(filePath, 'utf8');
                const lines = content.split('\n').length;
                console.log(`✓ ${file}: ${lines} lines`);
            } else {
                console.log(`✗ ${file}: NOT FOUND`);
            }
        }
        
        // Try to load a simple example
        console.log('\n2. Testing DBS example parsing...');
        const dbsPath = path.join(fixturesDir, 'DBS.txt');
        if (fs.existsSync(dbsPath)) {
            const dbsContent = fs.readFileSync(dbsPath, 'utf8');
            const examples = dbsContent.split('=== Example').filter(ex => ex.trim());
            console.log(`DBS has ${examples.length} examples`);
            
            if (examples.length > 0) {
                const firstExample = examples[0].trim();
                console.log(`First example preview (first 200 chars):`);
                console.log(firstExample.substring(0, 200) + '...');
                
                // Count rate lines
                const rateLines = firstExample.split('\n').filter(line => 
                    line.includes('SORA') || line.includes('%') || line.includes('fixed')
                ).length;
                console.log(`Rate lines detected: ${rateLines}`);
            }
        }
        
        console.log('\n3. Test completed successfully!');
        
    } catch (error) {
        console.error('Test failed:', error.message);
        console.error(error.stack);
    }
}

runSimpleTest();
