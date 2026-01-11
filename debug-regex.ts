// Debug specific regex patterns for OCBC parsing

const testLines = [
  "300K HDB 3M SORA .5 .5 .75 .75",
  "400K HDB/500K Pte .45 .45 .5 .75",
  "600K Pte .38 .38 .5 .75",
  "800K Pte .35 .35 .5 .75",
  "1m SORA .35 .35 .35 .35 .6",
  "3m SORA .28 .28 .3 .3 .6"
];

// Format 1: Standard with index
const format1 = /^(?<amt>[\d.]+[kKmM])\s+(?<ptype>HDB|Pte|Private)\s+(?<index>[13]M\s+SORA)\s+(?<y1>[\d.]+)\s+(?<y2>[\d.]+)\s+(?<y3>[\d.]+)\s+(?<y4>[\d.]+)(?:\s+([\d.]+))?/i;

// Format 1b: Simple condensed without explicit index
const format1b = /^(?<amt>[\d.]+[kKmM])\s+(?<ptype>HDB|Pte|Private)\s+(?<y1>[\d.]+)\s+(?<y2>[\d.]+)\s+(?<y3>[\d.]+)\s+(?<y4>[\d.]+)(?:\s+([\d.]+))?(?:\s*(?:Completed|appeal|No\s+CR))?/i;

// Format 2: Split property
const format2 = /^(?<amt1>[\d.]+[kKmM])\s+(?<ptype1>HDB)\/(?<amt2>[\d.]+[kKmM])\s+(?<ptype2>Pte)\s+(?<y1>[\d.]+)\s+(?<y2>[\d.]+)\s+(?<y3>[\d.]+)\s+(?<y4>[\d.]+)(?:\s+([\d.]+))?/i;

// Format 4: BUC style
const format4 = /^(?<index>[13]m\s+SORA)\s+(?<y1>[\d.]+)\s+(?<y2>[\d.]+)\s+(?<y3>[\d.]+)\s+(?<y4>[\d.]+)\s+(?<y5>[\d.]+)(?:\s+(?:appeal|No\s+CR))?/i;

console.log("=== REGEX PATTERN TESTING ===\n");

testLines.forEach((line, index) => {
  console.log(`${index + 1}. Testing: "${line}"`);
  
  const match1 = line.match(format1);
  if (match1) {
    console.log("   ✅ Format 1 (with index) matched:", match1.groups);
  }
  
  const match1b = line.match(format1b);
  if (match1b) {
    console.log("   ✅ Format 1b (simple condensed) matched:", match1b.groups);
  }
  
  const match2 = line.match(format2);
  if (match2) {
    console.log("   ✅ Format 2 (split property) matched:", match2.groups);
  }
  
  const match4 = line.match(format4);
  if (match4) {
    console.log("   ✅ Format 4 (BUC style) matched:", match4.groups);
  }
  
  if (!match1 && !match1b && !match2 && !match4) {
    console.log("   ❌ No patterns matched");
  }
  
  console.log("");
});
