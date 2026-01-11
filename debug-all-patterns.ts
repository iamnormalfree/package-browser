// Test all parser patterns against the condensed line to find which one intercepts it

const testLine = "300K HDB 3M SORA .5 .5 .75 .75";

console.log("=== COMPREHENSIVE PATTERN DEBUG ===");
console.log(`Testing line: "${testLine}"`);

// All patterns from the parser in order, with their names
const patterns = [
  // Legal block reset patterns
  { name: "Empty line", test: () => !testLine },
  { name: "Legal block reset 1", regex: /^(\d+\s+years?|Completed)/i },
  { name: "Legal block reset 2", regex: /^(Y\d+|Year\s+\d+)/i },
  
  // Section header patterns
  { name: "Section header 1", regex: /^(\d+)\s+years?\s+(.+)$/i },
  { name: "Section header 2", regex: /^Completed.*?\((\d+)\s*years?/i },
  
  // Fixed rate patterns
  { name: "Fixed rate", regex: /^(\d+)yr\s+fixed\s+([\d.]+)%\s+min\s+([\d.]+)([kmKM])(?:\s+(.*))?$/i },
  
  // Various other patterns that might have continue statements
  { name: "Skip patterns", regex: /^(STRICTLY|Remarks|Additional|Legal|Subsidy|Appeal|Cash|Rebate|Note)/i },
  { name: "Empty or whitespace", test: () => testLine.trim() === '' },
  
  // Rate patterns
  { name: "Thereafter rate", regex: /thereafter\s+([\d.]+)%?\s*(.*)/i },
  { name: "Min loan standalone", regex: /^\$?([\d.]+)\s*m\s*&?\s*above$/i },
  
  // BUC patterns
  { name: "BUC keyword", regex: /BUC/i },
  
  // The target condensed patterns
  { name: "Condensed Format 1", regex: /^(?<amt>[\d.]+[kKmM])\s+(?<ptype>HDB|Pte|Private)\s+(?<index>[13]M\s+SORA)\s+(?<y1>[\d.]+)\s+(?<y2>[\d.]+)\s+(?<y3>[\d.]+)\s+(?<y4>[\d.]+)(?:\s+([\d.]+))?/i },
];

let interceptedBy = null;

patterns.forEach(({ name, regex, test }) => {
  let matches = false;
  
  if (test) {
    matches = test();
  } else if (regex) {
    matches = regex.test(testLine);
  }
  
  if (matches) {
    console.log(`❌ ${name} MATCHES`);
    if (!interceptedBy) {
      interceptedBy = name;
    }
  } else {
    console.log(`✅ ${name} does not match`);
  }
});

console.log(`\n=== ANALYSIS ===`);
if (interceptedBy) {
  console.log(`🔍 First intercepting pattern: ${interceptedBy}`);
  console.log(`⚠️  This pattern likely has a 'continue' statement that prevents condensed line processing`);
} else {
  console.log(`✅ No patterns intercept the condensed line - issue must be elsewhere`);
}

// Test if the line contains any keywords that might trigger other logic
const keywords = ['STRICTLY', 'Remarks', 'Additional', 'Legal', 'Subsidy', 'Appeal', 'Cash', 'Rebate', 'Note', 'thereafter', 'BUC'];
const foundKeywords = keywords.filter(keyword => testLine.toLowerCase().includes(keyword.toLowerCase()));

if (foundKeywords.length > 0) {
  console.log(`🔍 Found keywords that might trigger other logic: ${foundKeywords.join(', ')}`);
} else {
  console.log(`✅ No problematic keywords found`);
}
