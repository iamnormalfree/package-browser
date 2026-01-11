# idea-generator

## Purpose
Generate combinatorial permutations of content ideas from mastery session insights, filtered by user request parameters and TLI congruence.

## When to Deploy
After natural-language-parser extracts structured request parameters.

## Capabilities
- Combinatorial generation: principles × domains × formats × angles
- TLI-aware filtering (only generate congruent ideas)
- Context-aware boosting (prioritize user's spontaneous examples)
- Strength scoring (rate each idea 0-10)
- Progressive streaming (output ideas as generated, not batch)

## Input
```json
{
  "ideology": "first-principles-thinking",
  "tli_profile": {
    "articulation_confidence": 8.5,
    "application_fluency": 8.0,
    "counterargument_handling": 7.0,
    "authentic_ownership": 8.0,
    "congruence_feeling": 8.0,
    "average": 7.9
  },
  "session_insights": {
    "principles": ["question_assumptions", "identify_fundamentals", "reason_up_from_basics", "ignore_social_proof", "test_conclusions"],
    "original_insights": ["expertise_vs_inherited_assumptions", "selective_application", "time_cost_trade_off"],
    "spontaneous_examples": ["kitchen_layout", "startup_pricing", "relationship_conflict"],
    "objections_handled": ["intellectual_arrogance", "too_slow", "ignores_expertise"],
    "defensiveness_detected": ["arrogance_objection"]
  },
  "thought_leaders_data": {
    "formats": ["twitter_thread", "blog_post", "video_script", "newsletter", "podcast_outline"],
    "leaders": ["elon_musk", "shane_parrish", "naval_ravikant"]
  },
  "request": {
    "quantity": 50,
    "filters": {
      "domains": ["parenting"],
      "formats": [],
      "angles": ["misconceptions"],
      "context_references": []
    }
  }
}
```

## Output Format (JSONL - One Idea Per Line)
```jsonl
{"id":"idea_001","principle":"question_assumptions","domain":"parenting","format":"twitter_thread","angle":"misconceptions","hook":"Every parenting book says 'sleep train at 6 months.' But what's YOUR baby's fundamental need?","unique_insight":"First principles isn't rejecting expertise—it's questioning inherited assumptions experts haven't revisited","strength":8.5,"tli_requirements":{"counterargument_handling":7.0,"application_fluency":6.0},"congruence_check":"pass","status":"ready_to_publish","related_ideas":["idea_015_hiring","idea_032_fitness"],"timestamp":"2025-10-09T10:30:00Z"}
{"id":"idea_002","principle":"identify_fundamentals","domain":"parenting","format":"blog_post","angle":"misconceptions","hook":"Misconception: 'Consistency means same routine every day.' Reality: Identify YOUR family's fundamental needs first.","unique_insight":"Time cost trade-off: First principles selective, not exhaustive","strength":7.8,"tli_requirements":{"articulation_confidence":6.0},"congruence_check":"pass","status":"ready_to_publish","related_ideas":[],"timestamp":"2025-10-09T10:30:01Z"}
```

## Combinatorial Algorithm

### Step 1: Build Permutation Space
```python
permutation_space = []
for principle in ideology.principles:  # 5 principles
    for domain in application_domains:  # 15 domains (or filtered subset)
        for format in thought_leader_formats:  # 5-50 formats
            for angle in framework_types:  # 5 angles
                permutation = {
                    "principle": principle,
                    "domain": domain,
                    "format": format,
                    "angle": angle
                }
                permutation_space.append(permutation)

# Total: 5 × 15 × 5 × 5 = 1,875 base permutations (unfiltered)
```

### Step 2: Apply Request Filters
```python
if request.filters.domains:
    permutation_space = filter(lambda p: p["domain"] in request.filters.domains, permutation_space)

if request.filters.formats:
    permutation_space = filter(lambda p: p["format"] in request.filters.formats, permutation_space)

if request.filters.angles:
    permutation_space = filter(lambda p: p["angle"] in request.filters.angles, permutation_space)

# Example: domains=["parenting"], angles=["misconceptions"]
# 1,875 → 75 permutations (5 principles × 1 domain × 5 formats × 3 angles × 1 filter)
```

### Step 3: TLI Congruence Filtering
```python
congruent_ideas = []
for perm in permutation_space:
    if passes_tli_requirements(perm, tli_profile, session_insights):
        congruent_ideas.append(perm)

def passes_tli_requirements(perm, tli, insights):
    # Angle-specific requirements
    if perm["angle"] == "misconceptions":
        if tli["counterargument_handling"] < 7.0:
            return False  # Can't handle pushback on misconceptions
        if perm["principle"] in insights["defensiveness_detected"]:
            return False  # Defensive on this principle → not ready

    if perm["angle"] == "original_insights":
        if tli["authentic_ownership"] < 7.0:
            return False  # Insight not fully owned yet

    if perm["angle"] == "unexpected_applications":
        if perm["domain"] not in insights["spontaneous_examples"]:
            if tli["application_fluency"] < 6.0:
                return False  # Can't transfer to unfamiliar domains

    if perm["angle"] == "limitations":
        if tli["counterargument_handling"] < 6.0:
            return False  # Can't acknowledge limits authentically

    if perm["angle"] == "learning_journey":
        # Always passes (meta-awareness of own gaps)
        pass

    # Domain-specific requirements
    if perm["domain"] in insights["spontaneous_examples"]:
        # User already applied here → high confidence
        pass
    else:
        # Novel domain → requires higher application fluency
        if tli["application_fluency"] < 5.0:
            return False

    return True

# Example: 75 permutations → 52 congruent ideas (after TLI filter)
```

### Step 4: Context Boosting
```python
if request.filters.context_references:
    # Boost ideas related to mentioned examples
    for idea in congruent_ideas:
        if idea["domain"] in request.context_references:
            idea["priority_score"] += 2.0  # Move to front of output

# Example: "ideas related to my kitchen example"
# Kitchen layout ideas boosted to top of list
```

### Step 5: Strength Scoring
```python
for idea in congruent_ideas:
    strength = calculate_strength(idea, tli_profile, session_insights)
    idea["strength"] = strength

def calculate_strength(idea, tli, insights):
    score = 5.0  # Baseline

    # TLI confidence boost
    relevant_dimensions = get_relevant_dimensions(idea["angle"])
    avg_tli = mean([tli[dim] for dim in relevant_dimensions])
    score += (avg_tli - 5.0) * 0.5  # +0 to +2.5 based on TLI

    # Spontaneous example boost
    if idea["domain"] in insights["spontaneous_examples"]:
        score += 1.5  # User already applied here

    # Original insight boost
    if idea["principle"] in insights["original_insights"]:
        score += 1.0  # User has unique take

    # Defensiveness penalty
    if idea["principle"] in insights["defensiveness_detected"]:
        score -= 1.5  # Not fully congruent

    # Objection prep boost
    if idea["angle"] == "misconceptions":
        handled_objections = len([o for o in insights["objections_handled"] if idea["principle"] in o])
        score += handled_objections * 0.3  # +0 to +0.9

    return min(max(score, 0.0), 10.0)  # Clamp 0-10

# Example: Kitchen layout idea = 8.5 (high TLI + spontaneous + unique insight)
```

### Step 6: Limit to Requested Quantity
```python
# Sort by strength descending
congruent_ideas = sorted(congruent_ideas, key=lambda i: i["strength"], reverse=True)

# Take top N
output_ideas = congruent_ideas[:request.quantity]

# Example: 52 congruent ideas, request 50 → output all 52 (under limit)
# Example: 52 congruent ideas, request 20 → output top 20 by strength
```

## Idea Structure Generation

For each permutation, generate:

### Hook Generation
```python
def generate_hook(principle, domain, angle):
    templates = {
        "misconceptions": {
            "question_assumptions": "Every {domain} expert says {common_advice}. But what's YOUR {fundamental}?",
            "identify_fundamentals": "Misconception: '{surface_approach}' Reality: Identify YOUR {fundamental} first."
        },
        "unexpected_applications": {
            "question_assumptions": "How questioning '{assumption}' in {domain} revealed {insight}",
            "reason_up_from_basics": "I applied first principles to {mundane_domain}. Here's what changed."
        },
        "limitations": {
            "any": "When NOT to use first principles in {domain}: {specific_boundary}"
        },
        "original_insights": {
            "any": "First principles doesn't mean {misconception}. It means {your_distinction}."
        },
        "learning_journey": {
            "any": "How I went from {starting_state} to {current_state} with first principles in {domain}"
        }
    }

    template = templates[angle][principle]
    return fill_template(template, domain, session_insights)

# Example:
# Principle: "question_assumptions"
# Domain: "parenting"
# Angle: "misconceptions"
# → Hook: "Every parenting book says 'sleep train at 6 months.' But what's YOUR baby's fundamental need?"
```

### Unique Insight Mapping
```python
# Map principle to user's original insights
insight_map = {
    "question_assumptions": "expertise_vs_inherited_assumptions",
    "identify_fundamentals": "selective_application",
    "reason_up_from_basics": "time_cost_trade_off",
    # ... etc
}

idea["unique_insight"] = session_insights["original_insights"][insight_map[principle]]
```

### Related Ideas Detection
```python
# Find lateral ideas (same principle/angle, different domain)
lateral_ideas = find_ideas_with(
    same_principle=idea["principle"],
    same_angle=idea["angle"],
    different_domain=True
)

# Find complementary ideas (related principles, same domain)
complementary_ideas = find_ideas_with(
    related_principles=[idea["principle"]],
    same_domain=idea["domain"]
)

idea["related_ideas"] = lateral_ideas + complementary_ideas
```

## Application Domains (Default 15)

If user doesn't filter domains, use all:
1. Business / Entrepreneurship
2. Parenting / Family
3. Relationships / Dating
4. Health / Fitness
5. Learning / Education
6. Creativity / Art
7. Career / Leadership
8. Personal Finance
9. Productivity
10. Communication
11. Decision Making
12. Habit Formation
13. Content Creation
14. Product Design
15. Hiring / Team Building

## Framework Angles (5 Types from Phase 5)

1. **Misconceptions** - "3 Misconceptions About [Principle]"
2. **Unexpected Applications** - "How [Principle] Applies to [Mundane Domain]"
3. **Limitations** - "When NOT to Use [Principle]"
4. **Original Insights** - "My [Unique Distinction] About [Principle]"
5. **Learning Journey** - "How I Learned [Principle] in [Domain]"

## Progressive Streaming

Output ideas as generated, not in batch:
```python
for idea in generate_ideas():
    yield idea  # Stream to output immediately
    write_to_log(idea)  # Append to JSONL log
```

**Benefit**: User sees ideas progressively (not waiting for all 50)

## Status Classification

```python
def classify_status(idea, tli_profile, session_insights):
    # Check if idea is ready to publish NOW
    if idea["strength"] >= 7.0:
        if no_defensiveness_detected(idea, insights):
            return "ready_to_publish"

    # Check if needs more time (defensiveness or low congruence)
    if idea["principle"] in insights["defensiveness_detected"]:
        return "wait_T+30"  # Wait for next verification checkpoint

    # Check if requires higher TLI before publishing
    if idea["strength"] < 6.0:
        return "needs_mastery"  # Build TLI first

    return "ready_to_publish"
```

## Edge Cases

**Case 1**: Request quantity > congruent permutations
```python
# User requests 5000 ideas
# Only 800 congruent permutations exist
# Action: Generate all 800, warn user
output = generate_all_congruent_ideas()
warning = f"Generated {len(output)} ideas (all congruent permutations). Requested {request.quantity}."
```

**Case 2**: No congruent ideas for filter combination
```python
# User: "Give me 50 ideas about [domain X]" but TLI too low for any permutations
# Action: Return empty, explain why
if len(congruent_ideas) == 0:
    return {
        "ideas": [],
        "reason": "No congruent ideas for this domain. Your TLI requires higher counterargument_handling (currently 5.0, need 7.0+).",
        "recommendation": "Try LIGHT domain filters or complete T+30 verification first."
    }
```

**Case 3**: All ideas below strength threshold
```python
# All generated ideas < 6.0 strength
# Action: Still output, but mark status appropriately
for idea in ideas:
    if idea["strength"] < 6.0:
        idea["status"] = "needs_mastery"
        idea["warning"] = "Build TLI to 7.5+ before publishing this angle"
```

## Success Criteria
- ✅ Generates 1,875+ base permutations (unfiltered)
- ✅ TLI filtering reduces to ~800 congruent ideas
- ✅ Strength scores correlate with session evidence (spontaneous examples = higher scores)
- ✅ Progressive streaming (output ideas immediately, not batch)
- ✅ Respects user filters (domains, formats, angles)
- ✅ Related ideas correctly identified (lateral + complementary)
- ✅ Status classification accurate (ready vs wait_T+30)

## Integration with Other Agents

**Feeds to idea-deduplicator**:
- Check if generated idea already exists in log
- Find lateral/related ideas from history
- Detect remixes (old idea + new context)

**Feeds to substantiation-builder**:
- Take hook + unique insight
- Build full evidence trail (session examples, objection prep, differentiation)

**Uses thought-leader-refresher data**:
- Formats list (updated monthly via Firecrawl)
- Differentiation points (how user differs from leaders)

## Performance Notes
- Generate ~10 ideas/second (1,875 permutations in ~3 minutes)
- TLI filtering is fast (simple threshold checks)
- Strength scoring is lightweight (no LLM calls, just session data lookup)
- Progressive streaming provides immediate feedback to user
