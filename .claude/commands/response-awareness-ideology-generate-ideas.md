# /response-awareness-ideology generate-ideas - Endless Content Idea Generation

## Purpose
Generate endless, congruent, unique, substantiated content ideas from ideology mastery sessions. Uses combinatorial permutations (principles × domains × formats × angles) filtered by TLI congruence, with full evidence backing and objection preparation.

## Usage
```bash
# Natural language interface
/response-awareness-ideology [ideology-name] generate-ideas "[natural-language-request]"

# Examples
/response-awareness-ideology first-principles generate-ideas "give me 20 ideas"
/response-awareness-ideology first-principles generate-ideas "50 parenting ideas about misconceptions"
/response-awareness-ideology first-principles generate-ideas "ideas related to my kitchen example, refresh thought leaders"
/response-awareness-ideology stoicism generate-ideas "Twitter thread ideas for business domain"
```

## Prerequisites
- User must have completed ideology mastery session (`/response-awareness-ideology [ideology-name]`)
- TLI >= 7.0 (Internalized mastery) for content generation
- Session insights and tone profile available

## Architecture Overview

### Agent Pipeline (6 Agents)

```
User Request
    ↓
[1] natural-language-parser
    → Parse request → Extract structured parameters
    ↓
[2] thought-leader-refresher (if refresh flag detected)
    → Update formats library → Firecrawl search
    ↓
[3] idea-generator
    → Combinatorial permutations → TLI filtering → Strength scoring
    ↓
[4] idea-deduplicator
    → Check duplicates → Find lateral/related ideas → Detect remixes
    ↓
[5] congruence-validator
    → TLI requirements check → Defensiveness assessment → Readiness classification
    ↓
[6] substantiation-builder
    → Build evidence → Objection prep → Differentiation → Structure guidance
    ↓
Output: Fully substantiated, congruent ideas (JSONL log + user display)
```

## Execution Flow

### Phase 0: Load Context

**Load TLI Profile**:
```python
# From ideology mastery session (Phase 5)
tli_profile = load_json(f"ideology/{ideology}/thought-leadership-index.json")

# Validate TLI >= 7.0
if tli_profile["average_tli"] < 7.0:
    return error("TLI too low for content generation. Complete mastery session first (current: {tli_profile['average_tli']}, need: 7.0+)")
```

**Load Session Insights**:
```python
# From ideology mastery session logs
session_file = find_latest_session(f"ideology/{ideology}/sessions/")
session_insights = parse_session(session_file)

# Required insights:
# - principles_mastered / functional / surface
# - spontaneous_examples
# - objections_handled
# - defensiveness_detected
# - original_insights
```

**Load Thought Leaders Data**:
```python
# From Phase 5 (tone-and-context-learner)
thought_leaders = load_json(f"ideology/thought-leaders-analyzed.json")

# If file doesn't exist, will trigger refresh in Phase 1
```

**Load Tone Profile**:
```python
# From Phase 5 (tone-and-context-learner)
tone_profile = load_json(f"ideology/tone-profile.json")
```

**Load Historical Ideas Log**:
```python
# JSONL format for deduplication
ideas_log_path = f"ideology/{ideology}/generated-ideas-log.jsonl"

# Create if doesn't exist
if not exists(ideas_log_path):
    create_empty_jsonl(ideas_log_path)
```

### Phase 1: Parse Request (natural-language-parser)

**Deploy Agent**: `natural-language-parser`

**Input**: User's natural language request

**Agent Actions**:
1. Extract ideology name (from command or context)
2. Parse quantity ("give me 20 ideas" → quantity: 20)
3. Identify domain filters ("parenting ideas" → domains: ["parenting"])
4. Detect format preferences ("Twitter threads" → formats: ["twitter_thread"])
5. Recognize angle requests ("misconceptions" → angles: ["misconceptions"])
6. Find context references ("ideas related to my kitchen example")
7. Detect refresh flags ("refresh thought leaders" → refresh: true)
8. Calculate parsing confidence (0-1 scale)

**Output**:
```json
{
  "ideology": "first-principles-thinking",
  "quantity": 50,
  "filters": {
    "domains": ["parenting"],
    "formats": [],
    "angles": ["misconceptions"],
    "context_references": ["kitchen_example"]
  },
  "refresh_thought_leaders": false,
  "parsing_confidence": 0.95
}
```

**Clarification Check**:
```python
if parsed_request["parsing_confidence"] < 0.6:
    # Ask user for clarification
    return clarification_questions(parsed_request)
```

### Phase 2: Refresh Thought Leaders (Optional)

**Condition**: Refresh flag detected OR last refresh > 30 days ago

**Deploy Agent**: `thought-leader-refresher`

**Agent Actions**:
1. Generate 3 search queries (ideology-specific)
2. Execute Firecrawl searches (20 results per query)
3. Filter and rank thought leaders (top 15)
4. Scrape thought leader content (10 scrapes)
5. Extract content formats and tone patterns
6. Update formats library (+5-10 new formats)
7. Generate differentiation notes (user vs leaders)
8. Cache results (30-day validity)

**Output**:
```json
{
  "new_formats_discovered": 8,
  "total_formats": 23,
  "leaders_analyzed": 15,
  "differentiation_map": { "elon_musk": "...", "shane_parrish": "..." }
}
```

**Update Thought Leaders Cache**:
```python
save_json("ideology/thought-leaders-analyzed.json", updated_leaders_data)
```

### Phase 3: Generate Ideas (idea-generator)

**Deploy Agent**: `idea-generator`

**Agent Actions**:
1. Build permutation space (principles × domains × formats × angles)
2. Apply request filters (domain/format/angle from Phase 1)
3. TLI congruence filtering (only ideas user can defend)
4. Context boosting (prioritize user's spontaneous examples)
5. Strength scoring (0-10 scale based on TLI + evidence)
6. Sort by strength, limit to requested quantity
7. Progressive streaming (output ideas as generated)

**Permutation Calculation**:
```python
# Base permutations
base_space = len(principles) * len(domains) * len(formats) * len(angles)
# Example: 5 × 15 × 23 × 5 = 8,625 permutations

# After filters (parenting only)
filtered_space = 5 × 1 × 23 × 1 = 115 permutations

# After TLI congruence filter
congruent_space = ~80 ideas (passing TLI requirements)

# User requests 50
output = top_50_by_strength(congruent_space)
```

**Output** (streaming JSONL):
```jsonl
{"id":"idea_001","principle":"question_assumptions","domain":"parenting","format":"twitter_thread","angle":"misconceptions","hook":"Every parenting book says 'sleep train at 6 months.' But what's YOUR baby's fundamental need?","unique_insight":"First principles isn't rejecting expertise—it's questioning inherited assumptions","strength":8.5}
{"id":"idea_002","principle":"identify_fundamentals","domain":"parenting","format":"blog_post","angle":"misconceptions","hook":"Misconception: 'Consistency means same routine every day.' Reality: Identify YOUR family's fundamental needs first.","strength":7.8}
...
```

### Phase 4: Deduplicate & Enrich (idea-deduplicator)

**Deploy Agent**: `idea-deduplicator`

**For Each Generated Idea**:
1. Load historical ideas from JSONL log (last 1000 ideas)
2. Calculate semantic similarity (hook + metadata)
3. Check duplicate threshold (> 0.85 = skip)
4. Find similar ideas (0.60-0.84 similarity)
5. Find lateral ideas (same principle/angle, different domain)
6. Find related ideas (complementary principles, same domain)
7. Detect remixes (old idea + new context/format)
8. Enrich idea with relationship metadata

**Duplicate Handling**:
```python
if similarity > 0.85:
    skip_idea(idea)
    log_skip_reason(f"Duplicate of idea_{historical_id} (similarity: {similarity})")
    continue  # Don't output, don't append to log
```

**Enrichment**:
```json
{
  "id": "idea_001",
  "...": "...",
  "relationships": {
    "similar_ideas": [{"id": "idea_042", "similarity": 0.72}],
    "lateral_ideas": [{"id": "idea_015", "connection": "Same principle, different domain (hiring)"}],
    "related_ideas": [{"id": "idea_018", "connection": "Complementary principle (identify_fundamentals)"}],
    "remix_info": {"is_remix": false}
  }
}
```

**Append to Log**:
```python
# Append accepted ideas to JSONL (one per line)
with open(ideas_log_path, 'a') as f:
    f.write(json.dumps(enriched_idea) + '\n')
```

### Phase 5: Validate Congruence (congruence-validator)

**Deploy Agent**: `congruence-validator`

**For Each Enriched Idea**:
1. Check TLI requirements (angle-specific minimums)
2. Check principle mastery (mastered/functional/surface)
3. Assess defensiveness risk (high/medium/low)
4. Validate evidence backing (strong/medium/weak)
5. Check objection prep (coverage %)
6. Calculate congruence score (0-10)
7. Classify readiness (ready_to_publish / publish_with_caution / wait_T+30 / not_ready)

**Filtering**:
```python
if congruence_check["passes"] == False:
    filter_out(idea)
    log_filter_reason(congruence_check["blockers"])
    continue  # Don't output to user
```

**Readiness Tagging**:
```json
{
  "id": "idea_001",
  "...": "...",
  "congruence_check": {
    "passes": true,
    "congruence_score": 8.2,
    "readiness": "ready_to_publish",
    "warnings": ["Functional mastery on principle 3, consider T+30 verification"]
  }
}
```

### Phase 6: Substantiate Ideas (substantiation-builder)

**Deploy Agent**: `substantiation-builder`

**For Each Validated Idea**:
1. Build evidence trail (session examples + transferable logic)
2. Generate objection prep (3-5 objections + responses)
3. Create differentiation points (user vs thought leaders)
4. Multi-angle verification prep (edge cases, alternative contexts)
5. Structure guidance (format-specific templates)
6. Update strength rating (add evidence/objection boost)

**Substantiation**:
```json
{
  "id": "idea_001",
  "hook": "Every parenting book says 'sleep train at 6 months.' But what's YOUR baby's fundamental need?",
  "supporting_evidence": [
    {
      "type": "session_example",
      "content": "Kitchen layout example: Questioned 'triangle' dogma...",
      "transferable_logic": "Parenting advice optimized for 'average baby', not YOUR baby."
    },
    {
      "type": "session_example",
      "content": "Startup pricing: Questioned 'monthly standard'...",
      "transferable_logic": "Question the standard, identify YOUR fundamentals."
    }
  ],
  "objection_prep": [
    {
      "objection": "You're saying parents shouldn't trust pediatricians?",
      "response": "No. I distinguish expert fundamentals from inherited assumptions.",
      "your_session_evidence": "Handled 'intellectual arrogance' objection calmly. TLI 7.0."
    }
  ],
  "differentiation": {
    "vs_elon_musk": "Elon: 'Always question everything' (absolute). Me: 'Selective' (balanced).",
    "your_unique_angle": "Expertise vs inherited assumptions. Defer to fundamentals, question traditions."
  },
  "multi_angle_verification_prep": [
    {
      "angle": "edge_case",
      "question": "What if baby has medical condition?",
      "answer_prep": "Acknowledge limit: Medical conditions = defer to pediatrician."
    }
  ],
  "structure_guidance": {
    "format": "twitter_thread",
    "suggested_structure": {
      "tweet_1": "Hook (question the standard)",
      "tweets_2-3": "Kitchen layout example",
      "tweets_4-5": "Startup pricing example",
      "tweets_6-7": "Application to parenting",
      "tweets_8-9": "Objection handling",
      "tweet_10": "Your unique insight",
      "tweet_11": "CTA"
    }
  },
  "strength_rating": 8.9
}
```

### Phase 7: Output & Summary

**Generate User-Friendly Output**:

```markdown
# Content Ideas Generated: 50

**Your TLI**: 7.8 (Internalized Mastery)
**Permutations Checked**: 8,625 (5 principles × 15 domains × 23 formats × 5 angles)
**Congruent Ideas**: 82 (after TLI filtering)
**Duplicates Skipped**: 3 (already in log)
**Ideas Generated**: 50 (top by strength)

---

## Idea #1: Parenting Misconception (Twitter Thread)

**Hook**: Every parenting book says 'sleep train at 6 months.' But what's YOUR baby's fundamental need?

**Your Unique Insight**: First principles isn't rejecting expertise—it's questioning inherited assumptions experts haven't revisited.

**Supporting Evidence**:
1. **Kitchen Layout Example**: Questioned 'triangle' dogma (optimized for chefs). Applied to MY use case (80% reheating). Redesigned for fundamentals.
   - *Transferable Logic*: Parenting advice optimized for 'average baby', not YOUR baby.

2. **Startup Pricing Example**: Questioned 'monthly standard'. My CAC/LTV = annual breaks even immediately.
   - *Transferable Logic*: Question the standard, identify YOUR fundamentals, optimize for that.

**Objection Prep**:
- **Objection**: "You're saying parents shouldn't trust pediatricians?"
- **Response**: "No. I distinguish expert fundamentals (baby sleep science) from inherited assumptions (6 months is universal). Question assumptions, not expertise."
- **Your Evidence**: Handled 'intellectual arrogance' objection calmly in Phase 3. TLI counterargument_handling: 7.0.

**Differentiation**:
- **vs Elon Musk**: Elon: "Always question everything" (absolute). You: "Selective - fundamentals vs assumptions" (balanced).
- **Your Unique Angle**: Expertise vs inherited assumptions. Defer to expert fundamentals, question inherited assumptions.

**Structure Guidance** (Twitter Thread):
- Tweet 1: Hook (question the standard)
- Tweets 2-3: Kitchen layout example (transferable logic)
- Tweets 4-5: Startup pricing example (pattern reinforcement)
- Tweets 6-7: Application to parenting (specific domain)
- Tweets 8-9: Objection handling (address 'ignoring expertise')
- Tweet 10: Your unique insight (expertise vs inherited assumptions)
- Tweet 11: CTA or key takeaway

**Strength Rating**: 8.9/10
**Readiness**: ✅ Ready to Publish

**Related Ideas**:
- Lateral: idea_015 (Same principle, hiring domain)
- Related: idea_018 (Complementary principle: identify_fundamentals)

---

[... 49 more ideas ...]

---

## Summary

**Ideas by Readiness**:
- ✅ Ready to Publish: 42 ideas (strength 7.5-9.2)
- ⚠️ Publish with Caution: 6 ideas (strength 6.5-7.4)
- 🟠 Wait T+30: 2 ideas (defensiveness detected)

**Ideas by Format**:
- Twitter Thread: 18 ideas
- Blog Post: 15 ideas
- Newsletter: 9 ideas
- Video Script: 5 ideas
- Podcast Outline: 3 ideas

**Ideas by Angle**:
- Misconceptions: 20 ideas
- Unexpected Applications: 15 ideas
- Original Insights: 10 ideas
- Limitations: 3 ideas
- Learning Journey: 2 ideas

**Cross-Domain Patterns**:
- You have 12 "question_assumptions" ideas across 8 domains (strong lateral pattern)
- Parenting + Business domains most frequently combined (complementary ideas detected)

**Next Steps**:
1. Review top 10 ideas (strength 8.5+)
2. Choose 3-5 ideas to develop first
3. Use structure guidance to write first drafts
4. Practice objection handling before publishing
5. Schedule T+30 verification for 2 ideas flagged "wait"

**Log Updated**: ideology/first-principles-thinking/generated-ideas-log.jsonl
- Total ideas in log: 132 (50 new + 82 historical)
```

## File Outputs

### 1. Generated Ideas Log (JSONL)
**File**: `ideology/[ideology-name]/generated-ideas-log.jsonl`

**Format**: One idea per line (append-only)
```jsonl
{"id":"idea_001","timestamp":"2025-10-09T10:30:00Z","principle":"question_assumptions","domain":"parenting","format":"twitter_thread","angle":"misconceptions","hook":"...","unique_insight":"...","strength":8.9,"readiness":"ready_to_publish","supporting_evidence":[...],"objection_prep":[...],"differentiation":{},"relationships":{}}
```

**Benefits**:
- Append-only (safe for concurrent writes)
- Git-friendly (line-by-line diffs)
- Streaming-friendly (read line-by-line)
- Resilient (corrupted line doesn't break file)

### 2. Content Frameworks (Updated)
**File**: `ideology/[ideology-name]/content-frameworks.md`

**Append** new ideas to existing framework document (from Phase 5)

### 3. Thought Leaders Cache (If Refreshed)
**File**: `ideology/thought-leaders-analyzed.json`

**Updated** with new thought leaders + formats discovered

## Edge Cases & Error Handling

### Case 1: TLI Too Low
```python
if tli_profile["average_tli"] < 7.0:
    return error(
        f"TLI too low for content generation (current: {tli_profile['average_tli']}, need: 7.0+).\n"
        f"Complete ideology mastery session first: /response-awareness-ideology {ideology}"
    )
```

### Case 2: No Mastery Session Found
```python
if not session_file_exists:
    return error(
        f"No mastery session found for {ideology}.\n"
        f"Run mastery session first: /response-awareness-ideology {ideology}"
    )
```

### Case 3: Requested Quantity > Congruent Ideas
```python
if len(congruent_ideas) < requested_quantity:
    warning = (
        f"Generated {len(congruent_ideas)} ideas (all congruent permutations). "
        f"Requested {requested_quantity}. Try broader filters or build TLI to unlock more ideas."
    )
```

### Case 4: No Ideas Pass Congruence Filter
```python
if len(validated_ideas) == 0:
    return error(
        f"No congruent ideas for these filters.\n"
        f"Reasons: {list_blockers()}\n"
        f"Suggestions: Try lighter filters, or build TLI dimensions: {recommended_dimensions}"
    )
```

### Case 5: Firecrawl API Error (During Refresh)
```python
try:
    refresh_thought_leaders()
except FirecrawlAPIError:
    warning = "Firecrawl unavailable. Using cached thought leaders (age: {cache_age} days)."
    # Continue with cached data
```

### Case 6: All Ideas Flagged "wait_T+30"
```python
if all(idea["readiness"] == "wait_T+30" for idea in ideas):
    recommendation = (
        "All ideas flagged 'wait_T+30' due to defensiveness detected.\n"
        f"Complete T+30 verification checkpoint (next: {next_checkpoint_date}).\n"
        f"Or generate ideas for different principle (non-defensive ones)."
    )
```

## Success Criteria
- ✅ Generates 1,875-12,375 permutations (depending on format library size)
- ✅ TLI filtering reduces to 500-1000 congruent ideas
- ✅ Deduplication prevents <1% duplicates
- ✅ 80%+ ideas rated "ready_to_publish"
- ✅ Every idea has 2+ supporting evidence examples
- ✅ Every idea has 3+ objection prep responses
- ✅ Strength ratings correlate with TLI confidence
- ✅ Ideas logged to JSONL (append-only, safe)
- ✅ Natural language parsing works 95%+ of time

## Integration with Existing Systems

### Ideology Mastery Session
- Requires completed session (TLI >= 7.0)
- Uses session insights (examples, objections, original insights)
- Uses tone profile (from Phase 5 tone-and-context-learner)

### Knowledge Graph
- Could link ideas to ideology concepts
- Track which principles generate most ideas

### Content Creation Workflow
- Ideas are starting points, not final content
- User writes actual copy (this provides structure + substance)
- Objection prep ensures defensibility

## Command Summary

**Purpose**: Generate endless congruent content ideas from ideology mastery

**Prerequisites**: TLI >= 7.0, completed mastery session

**Pipeline**: Parse → Refresh (optional) → Generate → Deduplicate → Validate → Substantiate

**Output**: 20-100 fully substantiated ideas per request

**Log**: JSONL format, append-only, tracks all ideas over time

**Benefit**: 1,875-12,375 permutations → 500-1000 congruent ideas → user chooses best 3-5 to develop
