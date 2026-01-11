import * as fs from 'fs';

// Read the RuleBasedParser.ts file
const filePath = './src/ai/RuleBasedParser.ts';
let content = fs.readFileSync(filePath, 'utf8');

console.log('=== FIXING TYPESCRIPT COMPILATION ERRORS ===');

// Fix 1: Variable redeclaration - rename first condensedMatch to condensedMatchFormat1
const firstCondensedMatchRegex = /(\s+)(let|const)\s+condensedMatch\s*=/;
const firstMatch = content.match(firstCondensedMatchRegex);

if (firstMatch) {
  console.log('✅ Found first condensedMatch declaration');
  // Replace the first occurrence
  content = content.replace(firstCondensedMatchRegex, '$1const condensedMatchFormat1 =');
  
  // Update all references to the first condensedMatch in the same block
  const blockEndIndex = content.indexOf('continue', content.indexOf('condensedMatchFormat1'));
  if (blockEndIndex !== -1) {
    const beforeBlock = content.substring(0, content.indexOf('condensedMatchFormat1'));
    const block = content.substring(content.indexOf('condensedMatchFormat1'), blockEndIndex + 8);
    const afterBlock = content.substring(blockEndIndex + 8);
    
    // Replace condensedMatch with condensedMatchFormat1 in this block only
    const fixedBlock = block.replace(/condensedMatch(?!Format1)/g, 'condensedMatchFormat1');
    content = beforeBlock + fixedBlock + afterBlock;
  }
  
  console.log('✅ Fixed first condensedMatch variable redeclaration');
} else {
  console.log('❌ Could not find first condensedMatch declaration');
}

// Fix 2: Type casting errors - convert to 'unknown' first
const typeCastingRegex = /\(pkg as Record<string, unknown>\)/g;
content = content.replace(typeCastingRegex, '(pkg as unknown as Record<string, unknown>)');
console.log('✅ Fixed type casting errors');

// Write the fixed content back
fs.writeFileSync(filePath, content);
console.log('✅ Fixed TypeScript compilation errors in RuleBasedParser.ts');

// Verify the fixes by checking for remaining issues
const remainingCondensedMatch = (content.match(/let condensedMatch\s*=/g) || []).length;
const remainingConstCondensedMatch = (content.match(/const condensedMatch\s*=/g) || []).length;

console.log(`\n=== VERIFICATION ===`);
console.log(`Remaining 'let condensedMatch': ${remainingCondensedMatch}`);
console.log(`Remaining 'const condensedMatch': ${remainingConstCondensedMatch}`);
console.log(`Total condensedMatch declarations: ${remainingCondensedMatch + remainingConstCondensedMatch}`);

if (remainingCondensedMatch + remainingConstCondensedMatch <= 1) {
  console.log('✅ Variable redeclaration issue should be resolved');
} else {
  console.log('⚠️  Multiple condensedMatch declarations still exist');
}
