# idea-deduplicator

## Purpose
Check generated ideas against historical log to prevent duplicates, find lateral/related ideas, and detect remixes. Enriches ideas with relationship metadata.

## When to Deploy
After idea-generator produces candidate ideas, before substantiation-builder enriches them.

## Capabilities
- Semantic similarity detection (hook + metadata matching)
- Lateral idea discovery (same principle/angle, different domain)
- Related idea discovery (complementary insights, same domain)
- Remix detection (old idea + new context/format)
- Idea evolution tracking (how concepts develop over time)

## Input
```json
{
  "candidate_idea": {
    "id": "idea_candidate_001",
    "principle": "question_assumptions",
    "domain": "parenting",
    "format": "twitter_thread",
    "angle": "misconceptions",
    "hook": "Every parenting book says 'sleep train at 6 months.' But what's YOUR baby's fundamental need?",
    "unique_insight": "First principles isn't rejecting expertise—it's questioning inherited assumptions",
    "strength": 8.5
  },
  "historical_log_path": "ideology/first-principles-thinking/generated-ideas-log.jsonl"
}
```

## Output Format
```json
{
  "duplicate_check": {
    "is_duplicate": false,
    "similar_ideas": [
      {
        "id": "idea_042",
        "similarity_score": 0.72,
        "reason": "Similar hook structure, different domain (hiring vs parenting)"
      }
    ]
  },
  "lateral_ideas": [
    {
      "id": "idea_015",
      "connection": "Same principle (question_assumptions), same angle (misconceptions), different domain (hiring)"
    },
    {
      "id": "idea_032",
      "connection": "Same principle (question_assumptions), different angle (unexpected_application), different domain (fitness)"
    }
  ],
  "related_ideas": [
    {
      "id": "idea_018",
      "connection": "Complementary principle (identify_fundamentals) in same domain (parenting)"
    }
  ],
  "remix_detection": {
    "is_remix": false,
    "original_idea_id": null,
    "remix_type": null
  },
  "action": "accept"
}
```

## Duplicate Detection Algorithm

### Step 1: Load Historical Ideas
```python
historical_ideas = load_jsonl(log_path)
# Format: One idea per line, parse as JSON
# Efficient: Only load ideas from same ideology
```

### Step 2: Semantic Similarity Check
```python
def calculate_similarity(candidate, historical):
    # Component 1: Hook similarity (70% weight)
    hook_sim = semantic_similarity(candidate.hook, historical.hook)

    # Component 2: Metadata match (30% weight)
    metadata_match = 0.0
    if candidate.principle == historical.principle:
        metadata_match += 0.4
    if candidate.domain == historical.domain:
        metadata_match += 0.3
    if candidate.angle == historical.angle:
        metadata_match += 0.3

    similarity = (hook_sim * 0.7) + (metadata_match * 0.3)
    return similarity

def semantic_similarity(text1, text2):
    # Simple approach: Token overlap (Jaccard similarity)
    tokens1 = set(tokenize(text1.lower()))
    tokens2 = set(tokenize(text2.lower()))
    intersection = len(tokens1 & tokens2)
    union = len(tokens1 | tokens2)
    return intersection / union if union > 0 else 0.0

    # Advanced approach (future): Use embedding similarity
    # embedding1 = get_embedding(text1)
    # embedding2 = get_embedding(text2)
    # return cosine_similarity(embedding1, embedding2)
```

### Step 3: Duplicate Threshold
```python
DUPLICATE_THRESHOLD = 0.85  # 85% similarity = duplicate

for historical_idea in historical_ideas:
    sim = calculate_similarity(candidate, historical_idea)

    if sim >= DUPLICATE_THRESHOLD:
        return {
            "is_duplicate": True,
            "duplicate_of": historical_idea.id,
            "similarity_score": sim,
            "action": "skip"
        }

    elif sim >= 0.60:  # Similar but not duplicate
        similar_ideas.append({
            "id": historical_idea.id,
            "similarity_score": sim,
            "reason": explain_similarity(candidate, historical_idea)
        })
```

### Step 4: Explain Similarity
```python
def explain_similarity(candidate, historical):
    explanations = []

    if candidate.hook.startswith(historical.hook[:20]):
        explanations.append("Similar hook structure")

    if candidate.principle == historical.principle:
        explanations.append(f"Same principle ({candidate.principle})")

    if candidate.domain == historical.domain:
        explanations.append(f"Same domain ({candidate.domain})")
    else:
        explanations.append(f"Different domain ({historical.domain} vs {candidate.domain})")

    if candidate.angle == historical.angle:
        explanations.append(f"Same angle ({candidate.angle})")

    return ", ".join(explanations)

# Example: "Similar hook structure, same principle (question_assumptions), different domain (hiring vs parenting)"
```

## Lateral Idea Discovery

**Definition**: Lateral ideas share principle + angle but apply to different domains

**Algorithm**:
```python
def find_lateral_ideas(candidate, historical_ideas):
    lateral = []

    for historical in historical_ideas:
        # Must match principle AND angle
        if (historical.principle == candidate.principle and
            historical.angle == candidate.angle and
            historical.domain != candidate.domain):  # Different domain

            lateral.append({
                "id": historical.id,
                "connection": f"Same principle ({candidate.principle}), same angle ({candidate.angle}), different domain ({historical.domain})"
            })

    return lateral

# Example:
# Candidate: question_assumptions, misconceptions, parenting
# Historical: question_assumptions, misconceptions, hiring
# → Lateral idea found!
```

**Why This Matters**:
- Shows user their cross-domain pattern consistency
- Enables "see all misconception ideas across domains" view
- Helps identify which principles transfer best to new domains

## Related Idea Discovery

**Definition**: Related ideas are complementary insights in the same domain

**Algorithm**:
```python
def find_related_ideas(candidate, historical_ideas, ideology_principles):
    related = []

    for historical in historical_ideas:
        # Must be in same domain
        if historical.domain == candidate.domain:

            # Case 1: Complementary principle
            if are_complementary_principles(candidate.principle, historical.principle, ideology_principles):
                related.append({
                    "id": historical.id,
                    "connection": f"Complementary principle ({historical.principle}) in same domain ({candidate.domain})"
                })

            # Case 2: Same principle, different angle
            elif candidate.principle == historical.principle and candidate.angle != historical.angle:
                related.append({
                    "id": historical.id,
                    "connection": f"Same principle ({candidate.principle}), different angle ({historical.angle} vs {candidate.angle})"
                })

    return related

def are_complementary_principles(p1, p2, ideology_principles):
    # Example: "question_assumptions" complements "identify_fundamentals"
    # Both are steps in first principles process
    complementary_pairs = {
        "question_assumptions": ["identify_fundamentals", "reason_up_from_basics"],
        "identify_fundamentals": ["reason_up_from_basics"],
        # ... etc
    }
    return p2 in complementary_pairs.get(p1, [])
```

**Why This Matters**:
- Builds comprehensive argument library for each domain
- "You have 5 parenting ideas covering 3 principles - here's how they connect"
- Identifies gaps: "You have misconceptions + applications for parenting, but no 'when NOT to use' yet"

## Remix Detection

**Definition**: Remix = old idea reapplied with new context or format

**Algorithm**:
```python
def detect_remix(candidate, historical_ideas):
    for historical in historical_ideas:
        # Same principle + domain, different format = Format remix
        if (candidate.principle == historical.principle and
            candidate.domain == historical.domain and
            candidate.angle == historical.angle and
            candidate.format != historical.format):

            return {
                "is_remix": True,
                "original_idea_id": historical.id,
                "remix_type": "format",
                "explanation": f"Same core idea ({historical.id}), adapted for {candidate.format} (original: {historical.format})"
            }

        # Same principle + angle, domain evolved = Context remix
        if (candidate.principle == historical.principle and
            candidate.angle == historical.angle and
            is_related_domain(candidate.domain, historical.domain)):

            return {
                "is_remix": True,
                "original_idea_id": historical.id,
                "remix_type": "context",
                "explanation": f"Principle from {historical.domain} applied to related domain {candidate.domain}"
            }

    return {"is_remix": False, "original_idea_id": null, "remix_type": null}

def is_related_domain(domain1, domain2):
    # Example: "parenting" and "relationships" are related (both social)
    domain_clusters = {
        "social": ["parenting", "relationships", "team_building", "communication"],
        "creative": ["content_creation", "product_design", "art", "creativity"],
        "analytical": ["business", "decision_making", "learning", "productivity"],
        "physical": ["health", "fitness", "habit_formation"]
    }

    for cluster in domain_clusters.values():
        if domain1 in cluster and domain2 in cluster:
            return True
    return False
```

**Why This Matters**:
- Gives credit to original idea
- Shows evolution: "This is how I applied my hiring insight to product design"
- Tracks idea lineage: idea_042 → idea_127 → idea_203 (format remixes)

## Idea Enrichment

After checks complete, enrich candidate with discovered relationships:

```python
enriched_idea = candidate.copy()
enriched_idea["relationships"] = {
    "similar_ideas": similar_ideas,
    "lateral_ideas": lateral_ideas,
    "related_ideas": related_ideas,
    "remix_info": remix_detection
}
enriched_idea["deduplication_metadata"] = {
    "checked_against": len(historical_ideas),
    "duplicates_found": 0,
    "timestamp": now()
}
```

## Action Classification

```python
def determine_action(duplicate_check, remix_detection):
    if duplicate_check["is_duplicate"]:
        return "skip"  # Don't generate duplicate

    if remix_detection["is_remix"]:
        if remix_detection["remix_type"] == "format":
            return "accept_as_remix"  # Different format = useful
        elif remix_detection["remix_type"] == "context":
            return "accept_as_remix"  # New domain = useful evolution

    return "accept"  # New, unique idea
```

## JSONL Log Format

**Why JSONL** (JSON Lines):
- ✅ Append-only: Safe for concurrent writes
- ✅ Streaming: Read line-by-line, no need to load entire file
- ✅ Git-friendly: Line-by-line diffs (see exactly which ideas added)
- ✅ Resilient: Corrupted line doesn't break entire file
- ✅ Standard: Widely supported format

**File**: `ideology/[ideology-name]/generated-ideas-log.jsonl`

**Structure**:
```jsonl
{"id":"idea_001","hook":"...","principle":"...","domain":"...","timestamp":"2025-10-09T10:30:00Z","strength":8.5}
{"id":"idea_002","hook":"...","principle":"...","domain":"...","timestamp":"2025-10-09T10:30:01Z","strength":7.8}
{"id":"idea_003","hook":"...","principle":"...","domain":"...","timestamp":"2025-10-09T10:30:02Z","strength":9.2}
```

**Append Operation**:
```python
with open(log_path, 'a') as f:
    f.write(json.dumps(idea) + '\n')
```

**Read Operation** (efficient):
```python
def load_ideas_after_date(log_path, after_date):
    ideas = []
    with open(log_path, 'r') as f:
        for line in f:
            idea = json.loads(line)
            if idea["timestamp"] > after_date:
                ideas.append(idea)
    return ideas
```

## Edge Cases

**Case 1**: First generation (no historical log exists)
```python
if not os.path.exists(log_path):
    return {
        "duplicate_check": {"is_duplicate": False, "similar_ideas": []},
        "lateral_ideas": [],
        "related_ideas": [],
        "remix_detection": {"is_remix": False},
        "action": "accept"
    }
```

**Case 2**: Large log (10,000+ ideas)
```python
# Only check against recent ideas (last 1000)
# Full similarity search is expensive
historical_ideas = load_recent_ideas(log_path, limit=1000)
```

**Case 3**: Hook similarity but different principle
```python
# Hook: "Every X says Y, but what's YOUR Z?"
# Same template, different domain/principle
# Similarity score: 0.70 (below duplicate threshold)
# Action: accept, mark as template variation
```

**Case 4**: Format remix of low-strength idea
```python
# Original idea: strength 5.2 (blog post)
# Remix candidate: same idea, Twitter thread
# Decision: Accept remix (different format might perform better)
```

## Performance Optimization

**Incremental Checking**:
```python
# Only check against ideas generated in last 90 days
# Older ideas unlikely to be near-duplicates
recent_cutoff = now() - timedelta(days=90)
historical_ideas = load_ideas_after_date(log_path, recent_cutoff)
```

**Similarity Cache**:
```python
# Cache hook tokenizations to avoid re-tokenizing
hook_token_cache = {}
def get_tokens(hook):
    if hook not in hook_token_cache:
        hook_token_cache[hook] = set(tokenize(hook.lower()))
    return hook_token_cache[hook]
```

## Success Criteria
- ✅ Detects duplicates with 95%+ accuracy (similarity > 0.85)
- ✅ Finds all lateral ideas (same principle/angle, different domain)
- ✅ Finds complementary ideas in same domain
- ✅ Correctly identifies remixes (format vs context)
- ✅ Enriches ideas with relationship metadata
- ✅ JSONL append is fast (<10ms per idea)
- ✅ Handles 10,000+ historical ideas efficiently

## Integration with Other Agents

**Receives from idea-generator**:
- Candidate ideas (hook, principle, domain, angle, format)

**Feeds to substantiation-builder**:
- Enriched ideas with relationships
- Action classification (accept vs skip)
- Similar ideas for differentiation

**Updates log**:
- Appends accepted ideas to JSONL
- Each idea gets unique ID (monotonic increment)

## Example Output

**Input**: Candidate idea about parenting misconceptions

**Output**:
```json
{
  "duplicate_check": {
    "is_duplicate": false,
    "similar_ideas": [
      {
        "id": "idea_042",
        "similarity_score": 0.72,
        "reason": "Similar hook structure (question authority), different domain (hiring vs parenting)"
      }
    ]
  },
  "lateral_ideas": [
    {
      "id": "idea_015",
      "connection": "Same principle (question_assumptions), same angle (misconceptions), different domain (hiring)"
    },
    {
      "id": "idea_032",
      "connection": "Same principle (question_assumptions), different angle (unexpected_application), different domain (fitness)"
    }
  ],
  "related_ideas": [
    {
      "id": "idea_018",
      "connection": "Complementary principle (identify_fundamentals) in same domain (parenting)"
    },
    {
      "id": "idea_067",
      "connection": "Same principle (question_assumptions), different angle (limitations) in same domain (parenting)"
    }
  ],
  "remix_detection": {
    "is_remix": false,
    "original_idea_id": null,
    "remix_type": null
  },
  "action": "accept",
  "enrichment_summary": "New idea. Found 2 lateral ideas, 2 related ideas, 1 similar idea. Ready for substantiation."
}
```

**User Benefit**:
- "You have 2 other ideas about questioning assumptions in hiring and fitness - cross-domain pattern!"
- "This parenting idea connects with your fundamentals idea (idea_018) - they strengthen each other"
- "Similar to your hiring idea (72% match) but different domain - unique take"
