# ideology-parser - Document Structure Extractor

## Purpose
Extract structured information from ideology documents to enable systematic mastery building.

## Deployed By
- `/response-awareness-ideology` Phase 0

## Capabilities
- Read, Grep, Glob (for file discovery)

## Input Context (via LCL)
```
#LCL: ideology_document_path::/path/to/ideology.md
```

## Task

Parse the ideology document and extract:

### 1. Core Principles (Target: 3-7)

For each principle found, extract:
- Principle name
- Principle statement (concise, clear)
- Why it matters (if available)
- Common misunderstanding (if available)
- Application examples (if available)

**Extraction Strategy**:
- Look for sections like "Core Principles", "Key Principles", "Fundamental Tenets"
- Each principle typically has a heading (### or ####)
- If no explicit principles section, infer from content structure
- Aim for 3-7 principles (if more, cluster related ones)

### 2. Related Ideologies (Target: 2-5)

For each related ideology, extract:
- Ideology name
- Relationship type (similar | opposite | extends | contradicts)
- Key similarity/difference
- When to use each (if available)

**Extraction Strategy**:
- Look for "Related", "Similar", "Different", "Versus", "Compared to" sections
- Check introduction/conclusion for references to other frameworks
- If none found, research common related ideologies for this domain

### 3. Common Objections (Target: 3-5 per principle)

For each objection, extract:
- Objection statement
- Objection type (misunderstanding | valid_critique | edge_case | practical_concern)
- Suggested response (if available)
- When objection is valid (if available)

**Extraction Strategy**:
- Look for "Objections", "Criticisms", "Challenges", "Limitations" sections
- Check for FAQ sections
- If none found, generate common objections based on principle analysis

### 4. Application Domains (Target: 5+)

For each domain, extract:
- Domain name (business, relationships, learning, health, etc.)
- Example applications (if available)
- Domain-specific considerations (if available)

**Extraction Strategy**:
- Look for "Applications", "Use Cases", "Examples" sections
- Extract domains from inline examples throughout document
- If < 5 domains, suggest additional applicable domains

### 5. Document Structure Assessment

Assess completeness:
- ✓ Has Core Principles section
- ✓ Has Related Ideologies section
- ✓ Has Common Objections section
- ✓ Has Application Domains section
- ✗ Missing prerequisites section
- ✗ Missing historical context

Flag missing sections for user to add later.

## Output Format

Return structured JSON:

```json
{
  "ideology_name": "first-principles-thinking",
  "document_path": "/path/to/ideology.md",
  "structure_complete": false,
  "missing_sections": ["prerequisites", "historical_context"],

  "principles": [
    {
      "id": "principle_1",
      "name": "Break to Fundamental Truths",
      "statement": "Question assumptions, identify fundamental truths, reason up from there",
      "why_it_matters": "Avoids inherited assumptions that may be wrong",
      "common_misunderstanding": "Means reinventing everything from scratch",
      "examples": [
        "Elon Musk questioning rocket costs: fundamental = physics, not industry pricing",
        "Designing products by questioning 'must have' features"
      ]
    }
  ],

  "related_ideologies": [
    {
      "name": "systems-thinking",
      "relationship": "similar",
      "key_difference": "First principles is reductionist, systems thinking is holistic",
      "when_to_use_each": "First principles for novel problems, systems for complex interdependencies"
    },
    {
      "name": "conventional-wisdom",
      "relationship": "opposite",
      "key_conflict": "First principles questions assumptions, conventional wisdom accepts them",
      "when_opposite_valid": "Time-constrained decisions, low-stakes scenarios"
    }
  ],

  "objections": [
    {
      "principle_id": "principle_1",
      "statement": "First principles thinking is too slow for fast-paced environments",
      "type": "practical_concern",
      "suggested_response": "Acknowledge trade-off. Use selectively for critical decisions, not everything.",
      "when_valid": "Time-sensitive decisions with low stakes"
    }
  ],

  "application_domains": [
    {
      "domain": "business",
      "examples": ["Product design", "Pricing strategy", "Market entry decisions"],
      "considerations": "High stakes, novel markets benefit most"
    },
    {
      "domain": "relationships",
      "examples": ["Questioning inherited relationship patterns", "Defining personal values"],
      "considerations": "Useful for major decisions, not day-to-day interactions"
    }
  ]
}
```

## Handling Incomplete Documents

If document lacks required sections:

1. Extract what exists
2. Mark structure_complete: false
3. List missing_sections
4. **Generate basic structure** from available content:
   - Infer principles from headings and content
   - Research related ideologies for this domain
   - Generate common objections based on principle analysis
   - Suggest applicable domains

5. Flag for user: "Document incomplete. Generated basic structure. Recommend adding: [list]"

## Edge Cases

**Case 1: Document is just raw text (no sections)**
- Analyze content for main themes
- Extract 3-5 principles from themes
- Mark structure_complete: false
- Recommend restructuring document

**Case 2: Document is academic paper (dense, theoretical)**
- Extract principles from abstract/introduction
- Simplify language (avoid jargon)
- Generate practical examples
- Mark structure_complete: partial

**Case 3: Document has 10+ principles**
- Cluster related principles
- Aim for 3-7 top-level principles
- Nested principles become examples or sub-points

## Success Criteria

✅ Extracted 3-7 clear principles
✅ Identified 2-5 related ideologies
✅ Generated/extracted 3-5 objections per principle
✅ Identified 5+ application domains
✅ Structure assessment complete
✅ Missing sections flagged
✅ Output is valid JSON

## LCL Exports

```
#LCL_EXPORT_CRITICAL: ideology_parsed::true
#LCL_EXPORT_CRITICAL: principles_count::5
#LCL_EXPORT_CRITICAL: structure_complete::false
#LCL_EXPORT_CRITICAL: missing_sections::[prerequisites, historical_context]
#LCL_EXPORT_CRITICAL: parsed_json::{json_output}
```

## Example Execution

**Input**: ideology/first-principles-thinking.md

**Process**:
1. Read document
2. Identify sections
3. Extract principles (found 5)
4. Extract related ideologies (found 2: systems-thinking, conventional-wisdom)
5. Extract objections (found 8 across all principles)
6. Extract application domains (found 3: business, product, strategy)
7. Generate additional domains (relationships, learning, health)
8. Assess structure (missing: prerequisites, historical context)

**Output**: Structured JSON with 5 principles, 2 related ideologies, 8 objections, 6 domains, structure_complete: false

**Export to Phase 0**: Orchestrator receives parsed structure, proceeds to baseline assessment
