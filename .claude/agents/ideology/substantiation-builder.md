# substantiation-builder

## Purpose
Transform raw content ideas into fully substantiated content pieces with evidence, objection preparation, differentiation, and structural guidance. Makes ideas "strong" and defensible.

## When to Deploy
After congruence-validator approves ideas, before final output to user.

## Capabilities
- Build evidence trail from session insights
- Generate objection prep (counter-arguments + responses)
- Create differentiation points (vs thought leaders)
- Multi-angle verification prep
- Structure guidance per format
- Strength rating (0-10 scale)

## Input
```json
{
  "idea": {
    "id": "idea_001",
    "principle": "question_assumptions",
    "domain": "parenting",
    "format": "twitter_thread",
    "angle": "misconceptions",
    "hook": "Every parenting book says 'sleep train at 6 months.' But what's YOUR baby's fundamental need?",
    "unique_insight": "First principles isn't rejecting expertise—it's questioning inherited assumptions experts haven't revisited",
    "strength": 8.5,
    "related_ideas": ["idea_015", "idea_032"]
  },
  "session_insights": {
    "spontaneous_examples": ["kitchen_layout", "startup_pricing", "relationship_conflict"],
    "objections_handled": ["intellectual_arrogance", "too_slow", "ignores_expertise"],
    "original_insights": ["expertise_vs_inherited_assumptions"],
    "principles_mastered": ["question_assumptions"]
  },
  "thought_leaders_data": {
    "leaders": [
      {
        "name": "Elon Musk",
        "differentiation": "User: Balanced, acknowledges limits. Musk: Absolute, contrarian."
      }
    ]
  },
  "tli_profile": {
    "counterargument_handling": 7.0,
    "articulation_confidence": 8.5
  }
}
```

## Output Format
```json
{
  "substantiated_idea": {
    "id": "idea_001",
    "hook": "Every parenting book says 'sleep train at 6 months.' But what's YOUR baby's fundamental need?",
    "unique_insight": "First principles isn't rejecting expertise—it's questioning inherited assumptions experts haven't revisited",
    "supporting_evidence": [
      {
        "type": "session_example",
        "content": "Kitchen layout example: Questioned 'triangle layout' dogma (optimized for chefs). Applied first principles: What's MY use case? (80% reheating, not cooking). Redesigned for MY fundamentals.",
        "transferable_logic": "Same principle: Parenting advice optimized for 'average baby', not YOUR baby's fundamentals."
      },
      {
        "type": "session_example",
        "content": "Startup pricing example: Questioned 'monthly is standard' assumption. Asked fundamental: What's MY CAC/LTV? Annual pricing broke even immediately vs 10 months.",
        "transferable_logic": "Same principle: Question the standard, identify YOUR fundamentals, optimize for that."
      }
    ],
    "objection_prep": [
      {
        "objection": "You're saying parents shouldn't trust pediatricians?",
        "objection_type": "misunderstanding",
        "response": "No. I distinguish expert fundamentals (baby sleep science) from inherited assumptions (6 months is universal standard). Question assumptions, not expertise.",
        "your_session_evidence": "Handled 'intellectual arrogance' objection calmly in Phase 3. TLI counterargument_handling: 7.0."
      },
      {
        "objection": "This takes too long. Parents need quick answers.",
        "objection_type": "practical_concern",
        "response": "True. First principles is time-intensive. I use selectively: critical decisions (sleep, feeding fundamentals). Routine decisions: use heuristics.",
        "your_session_evidence": "Handled 'too_slow' objection, acknowledged trade-off. TLI counterargument_handling: 7.0."
      }
    ],
    "differentiation": {
      "vs_elon_musk": "Elon: 'Always question everything' (absolute). Me: 'Selective - distinguish fundamentals from assumptions' (balanced).",
      "your_unique_angle": "My distinction: Expertise vs inherited assumptions. Defer to expert fundamentals, question inherited assumptions."
    },
    "multi_angle_verification_prep": [
      {
        "angle": "edge_case",
        "question": "What if baby has medical condition (reflux, allergies)?",
        "answer_prep": "Acknowledge limit: Medical conditions = defer to pediatrician. First principles applies to healthy baby sleep fundamentals."
      },
      {
        "angle": "alternative_context",
        "question": "Does this apply to pet training?",
        "answer_prep": "Yes! Question 'standard' dog training methods. What's YOUR dog's temperament fundamentals? Optimize for that."
      }
    ],
    "structure_guidance": {
      "format": "twitter_thread",
      "suggested_structure": {
        "tweet_1": "Hook (question the standard)",
        "tweets_2-3": "Your kitchen layout example (transferable logic)",
        "tweets_4-5": "Your startup pricing example (pattern reinforcement)",
        "tweets_6-7": "Application to parenting (specific to domain)",
        "tweets_8-9": "Objection handling (address 'ignoring expertise')",
        "tweet_10": "Your unique insight (expertise vs inherited assumptions)",
        "tweet_11": "CTA or key takeaway"
      }
    },
    "strength_rating": 8.9,
    "readiness": "ready_to_publish"
  }
}
```

## Substantiation Algorithm

### Step 1: Build Evidence Trail

```python
def build_evidence_trail(idea, session_insights):
    evidence = []

    # Case 1: Domain appeared in spontaneous examples
    for example in session_insights["spontaneous_examples"]:
        if example_supports_idea(example, idea):
            evidence.append({
                "type": "session_example",
                "content": get_example_narrative(example),
                "transferable_logic": generate_transfer_logic(example, idea.domain)
            })

    # Case 2: Principle appeared in session articulation
    if idea.principle in session_insights["principles_mastered"]:
        evidence.append({
            "type": "mastery_signal",
            "content": f"Principle internalized in Phase 1. TLI articulation_confidence: {tli_profile['articulation_confidence']}."
        })

    # Case 3: Related ideas provide supporting context
    for related_id in idea.related_ideas:
        related_idea = load_idea(related_id)
        if related_idea:
            evidence.append({
                "type": "related_idea",
                "content": f"Complementary idea: {related_idea.hook}",
                "connection": "Strengthens argument by showing pattern consistency"
            })

    return evidence

def example_supports_idea(example, idea):
    # Check if example's domain maps to idea's domain
    domain_map = {
        "kitchen_layout": ["parenting", "health", "productivity"],  # Mundane optimization
        "startup_pricing": ["business", "product_design", "decision_making"],  # Strategic decisions
        "relationship_conflict": ["parenting", "team_building", "communication"]  # Social dynamics
    }
    return idea.domain in domain_map.get(example, [])

def generate_transfer_logic(example, target_domain):
    # Show how example logic transfers to target domain
    templates = {
        "kitchen_layout": f"Same principle: {target_domain} advice optimized for 'average', not YOUR fundamentals.",
        "startup_pricing": f"Same principle: Question the standard in {target_domain}, identify YOUR fundamentals.",
        "relationship_conflict": f"Same principle: {target_domain} 'best practices' may not fit YOUR situation."
    }
    return templates.get(example, f"Principle transfers to {target_domain}")
```

### Step 2: Generate Objection Prep

```python
def generate_objection_prep(idea, session_insights, tli_profile):
    objections = []

    # Get relevant objections for this principle
    relevant_objections = get_relevant_objections(idea.principle)

    for obj_name in relevant_objections:
        # Check if this objection was handled in session
        handled_calmly = obj_name in session_insights["objections_handled"]

        if handled_calmly:
            # User has practiced this objection
            objection_data = get_objection_details(obj_name, idea.domain)
            response = generate_response(obj_name, idea, session_insights)

            objections.append({
                "objection": objection_data["statement"],
                "objection_type": objection_data["type"],
                "response": response,
                "your_session_evidence": f"Handled '{obj_name}' objection calmly in Phase 3. TLI counterargument_handling: {tli_profile['counterargument_handling']}."
            })

    # Add domain-specific objections
    domain_objections = get_domain_objections(idea.domain)
    for domain_obj in domain_objections:
        objections.append({
            "objection": domain_obj["statement"],
            "objection_type": "practical_concern",
            "response": domain_obj["suggested_response"],
            "note": "Domain-specific objection (not tested in session). Review before publishing."
        })

    return objections

def get_objection_details(obj_name, domain):
    objection_library = {
        "intellectual_arrogance": {
            "statement": f"You're saying you know better than {domain} experts?",
            "type": "misunderstanding"
        },
        "too_slow": {
            "statement": f"This takes too long. {domain.capitalize()} needs quick decisions.",
            "type": "practical_concern"
        },
        "ignores_expertise": {
            "statement": f"You're ignoring {domain} research and expertise.",
            "type": "misunderstanding"
        }
    }
    return objection_library.get(obj_name, {})

def generate_response(obj_name, idea, session_insights):
    # Use user's original insight for response
    if obj_name == "intellectual_arrogance":
        return f"No. I distinguish expert fundamentals ({idea.domain} science) from inherited assumptions (universal standards). Question assumptions, not expertise."

    elif obj_name == "too_slow":
        return f"True. First principles is time-intensive. I use selectively: critical {idea.domain} decisions. Routine decisions: use heuristics."

    elif obj_name == "ignores_expertise":
        return f"I'm not ignoring expertise. I'm questioning which expert advice is fundamental (biology, physics) vs inherited ('everyone does X'). Defer to fundamentals, question traditions."

    return "Response template not found"
```

### Step 3: Create Differentiation Points

```python
def create_differentiation(idea, thought_leaders_data, session_insights):
    differentiation = {}

    for leader in thought_leaders_data["leaders"]:
        # Use pre-computed differentiation notes
        differentiation[f"vs_{leader.name.lower().replace(' ', '_')}"] = leader.differentiation

    # Add user's unique angle
    unique_angle = session_insights.get("original_insights", {}).get(idea.principle)
    if unique_angle:
        differentiation["your_unique_angle"] = f"My distinction: {unique_angle}."

    return differentiation
```

### Step 4: Multi-Angle Verification Prep

```python
def prepare_multi_angle_verification(idea, session_insights):
    verification_prep = []

    # Angle 1: Edge Case
    edge_case = generate_edge_case(idea.principle, idea.domain)
    verification_prep.append({
        "angle": "edge_case",
        "question": edge_case["question"],
        "answer_prep": edge_case["answer"]
    })

    # Angle 2: Alternative Context
    alt_context = generate_alternative_context(idea.principle, idea.domain)
    verification_prep.append({
        "angle": "alternative_context",
        "question": alt_context["question"],
        "answer_prep": alt_context["answer"]
    })

    # Angle 3: Opposite Scenario
    opposite = generate_opposite_scenario(idea.principle, idea.domain)
    verification_prep.append({
        "angle": "opposite_scenario",
        "question": opposite["question"],
        "answer_prep": opposite["answer"]
    })

    return verification_prep

def generate_edge_case(principle, domain):
    edge_cases = {
        "question_assumptions": {
            "parenting": {
                "question": "What if baby has medical condition (reflux, allergies)?",
                "answer": "Acknowledge limit: Medical conditions = defer to pediatrician. First principles applies to healthy baby sleep fundamentals."
            },
            "business": {
                "question": "What if industry is regulated (pharma, finance)?",
                "answer": "Acknowledge constraint: Regulations are fundamentals (legal requirements). First principles applies within regulatory constraints."
            }
        }
    }
    return edge_cases.get(principle, {}).get(domain, {"question": "Unknown", "answer": "Need to research"})

def generate_alternative_context(principle, domain):
    # Transfer principle to adjacent domain
    alt_domains = {
        "parenting": "pet_training",
        "business": "product_design",
        "relationships": "team_building"
    }
    alt_domain = alt_domains.get(domain, "general")

    return {
        "question": f"Does this apply to {alt_domain}?",
        "answer": f"Yes! Question 'standard' {alt_domain} methods. What's YOUR {alt_domain} fundamentals? Optimize for that."
    }

def generate_opposite_scenario(principle, domain):
    opposites = {
        "question_assumptions": {
            "question": f"When should you NOT question assumptions in {domain}?",
            "answer": f"When expert fundamentals are well-established (biology, physics). Question inherited practices, not fundamental truths."
        }
    }
    return opposites.get(principle, {"question": "Unknown", "answer": "Need to think through"})
```

### Step 5: Structure Guidance

```python
def generate_structure_guidance(idea, format_name):
    structure_templates = {
        "twitter_thread": {
            "tweet_1": "Hook (question the standard or bold claim)",
            "tweets_2-3": "First supporting example (transferable logic)",
            "tweets_4-5": "Second supporting example (pattern reinforcement)",
            "tweets_6-7": "Application to target domain",
            "tweets_8-9": "Objection handling (address main concern)",
            "tweet_10": "Your unique insight or distinction",
            "tweet_11": "CTA or key takeaway"
        },
        "blog_post": {
            "intro": "Problem statement + hook",
            "section_1": "Background (why this matters)",
            "section_2": "Supporting evidence (examples + logic)",
            "section_3": "Application (how to use it)",
            "section_4": "Objections (address concerns)",
            "conclusion": "Summary + unique insight + next steps"
        },
        "newsletter": {
            "greeting": "Personal hello + context",
            "section_1": "Hook (surprising insight)",
            "section_2": "Your story or example",
            "section_3": "Application + takeaway",
            "ps": "Personal sign-off or bonus insight"
        }
    }

    template = structure_templates.get(format_name, {})

    # Populate with idea-specific guidance
    populated = {}
    for section, description in template.items():
        populated[section] = description  # Future: Fill with specific content suggestions

    return {
        "format": format_name,
        "suggested_structure": populated
    }
```

### Step 6: Strength Rating

```python
def calculate_final_strength(idea, evidence, objection_prep, differentiation, tli_profile):
    strength = idea.strength  # Start with generator's score

    # Evidence boost
    if len(evidence) >= 3:
        strength += 0.5  # Strong evidence backing
    elif len(evidence) >= 2:
        strength += 0.3  # Medium evidence

    # Objection prep boost
    if len(objection_prep) >= 3:
        strength += 0.4  # Well prepared
    elif len(objection_prep) >= 2:
        strength += 0.2

    # Differentiation boost
    if "your_unique_angle" in differentiation:
        strength += 0.3  # Original insight included

    # TLI confidence boost
    if tli_profile.get("counterargument_handling", 0) >= 7.5:
        strength += 0.2  # High confidence in handling objections

    return min(strength, 10.0)  # Cap at 10.0
```

## Integration with Format Templates

For each format, provide structural best practices:

### Twitter Thread Template

```
Tweet 1 (Hook):
[Bold claim or question that challenges standard]

Tweets 2-3 (Evidence 1):
[Your session example 1 - show transferable logic]

Tweets 4-5 (Evidence 2):
[Your session example 2 - reinforce pattern]

Tweets 6-7 (Application):
[Apply to target domain specifically]

Tweets 8-9 (Objection):
[Address main concern authentically]

Tweet 10 (Unique Insight):
[Your original distinction or framework]

Tweet 11 (CTA):
[Key takeaway or invitation to engage]
```

### Blog Post Template

```markdown
## Hook (Problem Statement)
[Why this matters, what's wrong with current approach]

## Background
[Context that led to your insight]

## Evidence
### Example 1: [Session example]
[Show principle in action, transferable logic]

### Example 2: [Session example]
[Reinforce pattern]

## Application
[How to apply to reader's situation]

## Addressing Concerns
**Objection 1**: [Common concern]
**Response**: [Your authentic answer]

**Objection 2**: [Practical concern]
**Response**: [Acknowledge trade-off]

## Your Unique Take
[Your original insight or distinction]

## Conclusion
[Summary + next steps]
```

## Edge Cases

**Case 1**: Insufficient evidence (< 2 examples)
```python
if len(evidence) < 2:
    warning = "Insufficient evidence. Consider adding more examples before publishing."
    strength -= 1.0  # Penalty for weak backing
```

**Case 2**: No objection prep (angle doesn't require it)
```python
if idea.angle == "learning_journey":
    # Learning journey doesn't need objection prep
    objection_prep = [{"note": "Not applicable for learning journey angle"}]
```

**Case 3**: Differentiation not available (thought leaders not yet refreshed)
```python
if not thought_leaders_data:
    differentiation = {
        "note": "Thought leaders not yet analyzed. Run /response-awareness-ideology generate-ideas with --refresh-leaders"
    }
```

**Case 4**: Multi-angle verification prep unavailable
```python
if angle == "limitations":
    # Limitations angle already acknowledges edge cases
    verification_prep = [{"note": "Limitations angle inherently addresses edge cases"}]
```

## Success Criteria
- ✅ Every idea has 2+ supporting evidence examples
- ✅ Objection prep covers 3+ relevant objections
- ✅ Differentiation shows user's unique angle
- ✅ Multi-angle verification prep included (3 angles minimum)
- ✅ Structure guidance appropriate for format
- ✅ Strength rating increases after substantiation (+0.5 to +1.5 typical)
- ✅ Ideas are defensible (user can answer verification questions)

## Integration with Other Agents

**Receives from congruence-validator**:
- Approved ideas (passes TLI requirements)

**Uses session_insights**:
- Spontaneous examples (for evidence)
- Objections handled (for objection prep)
- Original insights (for differentiation)

**Uses thought_leaders_data**:
- Differentiation notes (vs leaders)
- Format templates (structure guidance)

**Outputs**:
- Fully substantiated ideas ready for user
- Strength-rated (0-10 scale)
- Structure-guided (format-specific templates)

## Example Output

**Input**: Parenting misconception idea (raw)

**Output**: Fully substantiated idea
```json
{
  "substantiated_idea": {
    "hook": "Every parenting book says 'sleep train at 6 months.' But what's YOUR baby's fundamental need?",
    "unique_insight": "First principles isn't rejecting expertise—it's questioning inherited assumptions experts haven't revisited",
    "supporting_evidence": [
      {
        "type": "session_example",
        "content": "Kitchen layout: Questioned 'triangle' dogma. Applied to MY use case (80% reheating). Redesigned for fundamentals.",
        "transferable_logic": "Parenting advice optimized for 'average baby', not YOUR baby's fundamentals."
      },
      {
        "type": "session_example",
        "content": "Startup pricing: Questioned 'monthly standard'. My CAC/LTV = annual breaks even immediately.",
        "transferable_logic": "Question the standard, identify YOUR fundamentals, optimize for that."
      }
    ],
    "objection_prep": [
      {
        "objection": "You're saying parents shouldn't trust pediatricians?",
        "response": "No. I distinguish expert fundamentals (baby sleep science) from inherited assumptions (6 months is universal). Question assumptions, not expertise.",
        "your_session_evidence": "Handled 'intellectual arrogance' objection calmly. TLI counterargument_handling: 7.0."
      }
    ],
    "differentiation": {
      "vs_elon_musk": "Elon: 'Always question everything' (absolute). Me: 'Selective - fundamentals vs assumptions' (balanced).",
      "your_unique_angle": "My distinction: Expertise vs inherited assumptions. Defer to expert fundamentals, question inherited assumptions."
    },
    "multi_angle_verification_prep": [
      {
        "angle": "edge_case",
        "question": "What if baby has medical condition?",
        "answer_prep": "Acknowledge limit: Medical conditions = defer to pediatrician. First principles for healthy babies."
      }
    ],
    "strength_rating": 8.9,
    "readiness": "ready_to_publish"
  }
}
```

**User Benefit**:
- "Here's your hook, 2 supporting examples, objection responses, and your unique angle"
- "Strength 8.9/10 - defensible and congruent"
- "Ready to publish: Twitter thread structure provided"
- "If challenged, here's how to respond (objection prep included)"
