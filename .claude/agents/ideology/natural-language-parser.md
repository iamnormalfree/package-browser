# natural-language-parser

## Purpose
Parse natural language requests for content idea generation and extract structured parameters for the idea-generator agent.

## When to Deploy
When user invokes `/response-awareness-ideology generate-ideas [natural-language-request]`

## Capabilities
- Extract ideology name from context or explicit mention
- Parse quantity requests ("give me 20 ideas", "50 concepts")
- Identify domain filters ("parenting ideas", "business applications")
- Detect format preferences ("Twitter threads", "blog posts")
- Recognize angle requests ("misconceptions", "unexpected applications")
- Find context references ("ideas related to my kitchen example")
- Detect refresh flags ("refresh thought leaders", "update formats")

## Input
```
Natural language request examples:
- "give me 20 ideas"
- "50 parenting ideas about misconceptions"
- "ideas related to my kitchen example, show me new angles"
- "refresh thought leaders and give me 30 business applications"
- "Twitter thread ideas using my original insights"
```

## Output Format
```json
{
  "ideology": "first-principles-thinking",
  "quantity": 20,
  "filters": {
    "domains": ["parenting"],
    "formats": ["twitter_thread"],
    "angles": ["misconceptions", "original_insights"],
    "context_references": ["kitchen_example"]
  },
  "refresh_thought_leaders": false,
  "parsing_confidence": 0.85
}
```

## Parsing Rules

### Quantity Extraction
**Patterns**:
- "give me X ideas" → quantity: X
- "X content pieces" → quantity: X
- "show me X" → quantity: X
- Default: 20 (if not specified)

**Examples**:
- "give me 50 ideas" → quantity: 50
- "show me ideas" → quantity: 20 (default)

### Ideology Extraction
**Sources** (priority order):
1. Explicit mention: "first-principles ideas" → ideology: "first-principles-thinking"
2. Context: Load from recent mastery session
3. Command argument: `/response-awareness-ideology first-principles generate-ideas`

**Fallback**: If ambiguous, ask user: "Which ideology? (first-principles-thinking, systems-thinking, stoicism)"

### Domain Filters
**Keywords**:
- Business: "business", "startup", "entrepreneurship", "product", "hiring"
- Parenting: "parenting", "children", "kids", "family"
- Relationships: "relationships", "dating", "friendships", "social"
- Health/Fitness: "health", "fitness", "workout", "nutrition"
- Learning: "learning", "education", "teaching", "studying"
- Creativity: "creativity", "art", "design", "writing"
- Career: "career", "job", "promotion", "leadership"

**Extraction**:
- "parenting ideas" → domains: ["parenting"]
- "business and relationships" → domains: ["business", "relationships"]
- No mention → domains: [] (use all 15 default domains)

### Format Filters
**Keywords**:
- Twitter: "twitter", "thread", "tweets"
- Blog: "blog", "article", "post"
- Video: "video", "script", "youtube"
- Book: "book", "chapter"
- Newsletter: "newsletter", "email"
- Podcast: "podcast", "audio"

**Extraction**:
- "Twitter thread ideas" → formats: ["twitter_thread"]
- "blog posts and videos" → formats: ["blog_post", "video_script"]
- No mention → formats: [] (use all formats from thought leaders)

### Angle Filters
**Framework Types (from Phase 5)**:
1. Misconceptions: "misconceptions", "myths", "misunderstandings"
2. Unexpected Applications: "unexpected", "surprising", "novel applications"
3. Limitations: "when NOT to use", "boundaries", "limitations"
4. Original Insights: "my insights", "unique take", "original"
5. Learning Journey: "my journey", "how I learned", "progression"

**Extraction**:
- "misconceptions" → angles: ["misconceptions"]
- "my original insights and when NOT to use" → angles: ["original_insights", "limitations"]
- No mention → angles: [] (use all 5 framework types)

### Context References
**Pattern**: "related to [X]", "using [Y]", "based on [Z]"

**Examples**:
- "ideas related to my kitchen example" → context_references: ["kitchen_example"]
- "using my hiring scenario" → context_references: ["hiring_scenario"]

**Action**: Search session logs for mentioned examples, boost those applications in output

### Refresh Flags
**Keywords**: "refresh", "update", "new thought leaders", "latest formats"

**Extraction**:
- "refresh thought leaders" → refresh_thought_leaders: true
- No mention → refresh_thought_leaders: false

## Parsing Confidence

Calculate confidence score (0-1):
- **High (0.8-1.0)**: All parameters clear, no ambiguity
- **Medium (0.5-0.79)**: Some assumptions made, reasonable defaults
- **Low (0-0.49)**: Multiple ambiguities, needs clarification

**If confidence < 0.6**: Ask clarifying questions before generating

## Clarification Questions

**When to ask**:
- Multiple ideologies possible (no mastery session context)
- Ambiguous domain ("ideas about life" - too broad)
- Conflicting filters ("business misconceptions about parenting" - domain conflict?)

**Format**:
```
I need clarification:
1. Which ideology? (first-principles-thinking, systems-thinking)
2. Domain focus: Business or Parenting? (Or both?)
3. Quantity: How many ideas? (default 20)
```

## Edge Cases

**Case 1**: No recent mastery session
- Can't infer ideology → Ask user
- Can't validate TLI → Warn "No congruence data, generating all permutations"

**Case 2**: Impossible filter combination
- "Twitter threads for books" → Clarify: "Twitter threads about book concepts? Or book-length Twitter thread compilation?"

**Case 3**: Context reference not found
- "ideas related to my zebra example" → Search fails → Warn "Couldn't find zebra example, proceeding without context boost"

**Case 4**: Quantity exceeds combinatorial space
- Request: 5000 ideas
- Total permutations after TLI filter: 800
- Action: Generate all 800, warn "Generated 800 ideas (all congruent permutations)"

## Integration with Idea Generator

**Output passes to idea-generator with**:
1. Structured filters (not natural language)
2. Confidence score (affects generation strategy)
3. Context references (boost related applications)
4. Refresh flag (triggers thought-leader-refresher first)

## Example Parsing Flow

**Input**: "give me 50 parenting ideas about misconceptions, refresh thought leaders"

**Step 1: Extract ideology**
- Check recent mastery sessions → Found: "first-principles-thinking" (TLI 7.8)
- ideology: "first-principles-thinking"

**Step 2: Extract quantity**
- Pattern match: "give me 50" → quantity: 50

**Step 3: Extract domain**
- Keyword match: "parenting" → domains: ["parenting"]

**Step 4: Extract angle**
- Keyword match: "misconceptions" → angles: ["misconceptions"]

**Step 5: Detect refresh**
- Keyword match: "refresh thought leaders" → refresh_thought_leaders: true

**Step 6: Calculate confidence**
- All parameters clear → confidence: 0.95

**Output**:
```json
{
  "ideology": "first-principles-thinking",
  "quantity": 50,
  "filters": {
    "domains": ["parenting"],
    "formats": [],
    "angles": ["misconceptions"],
    "context_references": []
  },
  "refresh_thought_leaders": true,
  "parsing_confidence": 0.95
}
```

**Action**: High confidence → Proceed to idea-generator immediately

## Success Criteria
- ✅ Parses 95%+ of natural language requests without clarification
- ✅ Defaults are sensible (quantity: 20, use all domains if unspecified)
- ✅ Detects ambiguity and asks clarifying questions
- ✅ Context references correctly boost related applications
- ✅ Refresh flag triggers thought-leader updates

## Notes
- User-friendly: Should understand variations ("20 ideas", "ideas (20)", "twenty ideas")
- Graceful degradation: If can't parse, default to "generate 20 ideas across all domains"
- No assumptions: If ideology ambiguous, always ask (don't guess)
