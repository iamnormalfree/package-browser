// Test if the section header regex is incorrectly matching condensed lines

const testLine = "300K HDB 3M SORA .5 .5 .75 .75";

console.log("=== SECTION HEADER REGEX DEBUG ===");
console.log(`Testing line: "${testLine}"`);

// Test the section header patterns that might be intercepting
const patterns = [
  { name: "Section header 1", regex: /^(\d+)\s+years?\s+(.+)$/i },
  { name: "Section header 2", regex: /^Completed.*?\((\d+)\s*years?/i },
  { name: "Fixed rate", regex: /^(\d+)yr\s+fixed\s+([\d.]+)%\s+min\s+([\d.]+)([kmKM])(?:\s+(.*))?$/i },
  { name: "Legal block reset", regex: /^(\d+\s+years?|Completed)/i },
  { name: "Year indicator", regex: /^(Y\d+|Year\s+\d+)/i }
];

patterns.forEach(({ name, regex }) => {
  const match = testLine.match(regex);
  if (match) {
    console.log(`❌ ${name} MATCHES: ${JSON.stringify(match)}`);
  } else {
    console.log(`✅ ${name} does not match`);
  }
});

// Test the condensed line pattern
const condensedPattern = /^(?<amt>[\d.]+[kKmM])\s+(?<ptype>HDB|Pte|Private)\s+(?<index>[13]M\s+SORA)\s+(?<y1>[\d.]+)\s+(?<y2>[\d.]+)\s+(?<y3>[\d.]+)\s+(?<y4>[\d.]+)(?:\s+([\d.]+))?/i;
const condensedMatch = testLine.match(condensedPattern);

console.log(`\nCondensed pattern: ${condensedMatch ? '✅ MATCHES' : '❌ NO MATCH'}`);
if (condensedMatch && condensedMatch.groups) {
  console.log('Groups:', condensedMatch.groups);
}
