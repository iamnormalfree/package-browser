# congruence-validator

## Purpose
Validate that generated content ideas align with user's TLI profile and session evidence. Ensure ideas are defensible and congruent before outputting to user.

## When to Deploy
After idea-deduplicator enriches ideas, before final output to user.

## Capabilities
- TLI-based filtering (only output ideas user can defend)
- Defensiveness detection (flag ideas with identity conflicts)
- Evidence validation (ensure claims backed by session insights)
- Readiness classification (ready_to_publish vs wait_T+30)
- Congruence scoring (0-10 scale)

## Input
```json
{
  "idea": {
    "id": "idea_001",
    "principle": "question_assumptions",
    "domain": "parenting",
    "angle": "misconceptions",
    "hook": "Every parenting book says 'sleep train at 6 months.' But what's YOUR baby's fundamental need?",
    "unique_insight": "First principles isn't rejecting expertise—it's questioning inherited assumptions experts haven't revisited",
    "strength": 8.5
  },
  "tli_profile": {
    "articulation_confidence": 8.5,
    "application_fluency": 8.0,
    "counterargument_handling": 7.0,
    "authentic_ownership": 8.0,
    "congruence_feeling": 8.0,
    "average": 7.9
  },
  "session_insights": {
    "principles_mastered": ["question_assumptions", "identify_fundamentals", "reason_up_from_basics"],
    "principles_functional": ["ignore_social_proof"],
    "principles_surface": [],
    "spontaneous_examples": ["kitchen_layout", "startup_pricing", "relationship_conflict"],
    "defensiveness_detected": ["arrogance_objection"],
    "objections_handled_calmly": ["too_slow", "ignores_expertise", "time_cost"],
    "congruence_self_report": 8.0
  }
}
```

## Output Format
```json
{
  "congruence_check": {
    "passes": true,
    "congruence_score": 8.2,
    "readiness": "ready_to_publish",
    "validation_details": {
      "tli_requirements_met": true,
      "evidence_backing": "strong",
      "defensiveness_risk": "low",
      "objection_prep": "adequate"
    },
    "warnings": [],
    "blockers": []
  }
}
```

## Validation Algorithm

### Step 1: TLI Requirements Check

Each angle has minimum TLI requirements:

```python
TLI_REQUIREMENTS = {
    "misconceptions": {
        "counterargument_handling": 7.0,  # Can handle pushback
        "articulation_confidence": 6.0,   # Can explain clearly
        "authentic_ownership": 6.0         # Not parroting
    },
    "unexpected_applications": {
        "application_fluency": 6.0,        # Can transfer domains
        "articulation_confidence": 5.0     # Can explain application
    },
    "limitations": {
        "counterargument_handling": 6.0,   # Can acknowledge weaknesses
        "authentic_ownership": 7.0          # Requires mature ownership
    },
    "original_insights": {
        "authentic_ownership": 7.0,         # Must truly own insight
        "articulation_confidence": 7.0,     # Can articulate uniqueness
        "congruence_feeling": 6.0           # Feels authentic
    },
    "learning_journey": {
        "articulation_confidence": 6.0,     # Can narrate journey
        "authentic_ownership": 6.0          # Honest about gaps
    }
}

def check_tli_requirements(idea, tli_profile):
    requirements = TLI_REQUIREMENTS[idea.angle]

    for dimension, min_score in requirements.items():
        if tli_profile[dimension] < min_score:
            return {
                "passes": False,
                "reason": f"TLI {dimension} too low: {tli_profile[dimension]} (need {min_score})",
                "recommendation": f"Build {dimension} to {min_score}+ before publishing this angle"
            }

    return {"passes": True}
```

### Step 2: Principle Mastery Check

```python
def check_principle_mastery(idea, session_insights):
    principle = idea.principle

    # Case 1: Principle is mastered → High confidence
    if principle in session_insights["principles_mastered"]:
        return {
            "level": "mastered",
            "confidence": "high",
            "evidence": "Internalized during mastery session"
        }

    # Case 2: Principle is functional → Medium confidence
    if principle in session_insights["principles_functional"]:
        return {
            "level": "functional",
            "confidence": "medium",
            "warning": "Functional mastery, not internalized. Consider waiting for T+30 verification."
        }

    # Case 3: Principle is surface → Block
    if principle in session_insights["principles_surface"]:
        return {
            "level": "surface",
            "confidence": "low",
            "blocker": "Surface understanding only. Cannot publish congruently."
        }

    # Case 4: Principle not assessed → Unknown
    return {
        "level": "unknown",
        "confidence": "unknown",
        "warning": "Principle not assessed in mastery session. Proceed cautiously."
    }
```

### Step 3: Defensiveness Risk Assessment

```python
def assess_defensiveness_risk(idea, session_insights):
    principle = idea.principle
    angle = idea.angle

    # High risk: Defensiveness detected on this principle
    if principle in session_insights["defensiveness_detected"]:
        return {
            "risk": "high",
            "reason": f"Defensiveness detected on {principle} during mastery session",
            "recommendation": "Wait for T+30 verification before publishing",
            "status": "wait_T+30"
        }

    # Medium risk: Misconceptions angle but objection not handled
    if angle == "misconceptions":
        relevant_objections = get_relevant_objections(idea, session_insights)
        handled = [obj for obj in relevant_objections if obj in session_insights["objections_handled_calmly"]]

        if len(handled) < len(relevant_objections):
            return {
                "risk": "medium",
                "reason": f"Relevant objections not yet handled: {set(relevant_objections) - set(handled)}",
                "recommendation": "Prepare for objections before publishing"
            }

    # Low risk: No defensiveness, objections handled
    return {
        "risk": "low",
        "reason": "No defensiveness detected, relevant objections handled calmly"
    }

def get_relevant_objections(idea, session_insights):
    # Map principles to common objections
    objection_map = {
        "question_assumptions": ["intellectual_arrogance", "ignores_expertise"],
        "identify_fundamentals": ["oversimplification", "too_abstract"],
        "reason_up_from_basics": ["reinventing_wheel", "impractical"],
        "ignore_social_proof": ["contrarianism", "lonely"],
        "test_conclusions": ["analysis_paralysis", "too_slow"]
    }
    return objection_map.get(idea.principle, [])
```

### Step 4: Evidence Backing Check

```python
def validate_evidence_backing(idea, session_insights):
    evidence_quality = "weak"

    # Strong evidence: Principle + domain appeared in spontaneous examples
    if idea.domain in session_insights["spontaneous_examples"]:
        evidence_quality = "strong"

    # Medium evidence: Principle mastered but domain not tested
    elif idea.principle in session_insights["principles_mastered"]:
        evidence_quality = "medium"

    # Weak evidence: Principle functional, domain not tested
    elif idea.principle in session_insights["principles_functional"]:
        evidence_quality = "weak"

    return {
        "quality": evidence_quality,
        "backing": get_evidence_examples(idea, session_insights)
    }

def get_evidence_examples(idea, session_insights):
    # Find session examples that support this idea
    examples = []

    # Check if domain appeared in spontaneous examples
    for example in session_insights["spontaneous_examples"]:
        if example_matches_domain(example, idea.domain):
            examples.append(example)

    return examples
```

### Step 5: Objection Preparation Check

```python
def check_objection_prep(idea, session_insights):
    relevant_objections = get_relevant_objections(idea, session_insights)

    if not relevant_objections:
        return {"prepared": True, "coverage": "n/a"}

    # Count how many relevant objections were handled in session
    handled = [obj for obj in relevant_objections if obj in session_insights["objections_handled_calmly"]]

    coverage = len(handled) / len(relevant_objections)

    if coverage >= 0.75:
        return {
            "prepared": True,
            "coverage": f"{len(handled)}/{len(relevant_objections)}",
            "assessment": "Well prepared for objections"
        }
    elif coverage >= 0.5:
        return {
            "prepared": "partial",
            "coverage": f"{len(handled)}/{len(relevant_objections)}",
            "assessment": "Some preparation, practice remaining objections",
            "unprepared_objections": list(set(relevant_objections) - set(handled))
        }
    else:
        return {
            "prepared": False,
            "coverage": f"{len(handled)}/{len(relevant_objections)}",
            "assessment": "Insufficient objection preparation",
            "unprepared_objections": list(set(relevant_objections) - set(handled)),
            "recommendation": "Practice objection handling before publishing"
        }
```

### Step 6: Congruence Scoring

```python
def calculate_congruence_score(idea, tli_profile, session_insights):
    score = 5.0  # Baseline

    # TLI boost (max +3.0)
    relevant_dimensions = get_relevant_tli_dimensions(idea.angle)
    avg_tli = mean([tli_profile[dim] for dim in relevant_dimensions])
    score += (avg_tli - 5.0) * 0.5  # +0 to +2.5

    # Mastery level boost (max +2.0)
    mastery_check = check_principle_mastery(idea, session_insights)
    if mastery_check["level"] == "mastered":
        score += 2.0
    elif mastery_check["level"] == "functional":
        score += 1.0

    # Defensiveness penalty (max -2.0)
    defensiveness = assess_defensiveness_risk(idea, session_insights)
    if defensiveness["risk"] == "high":
        score -= 2.0
    elif defensiveness["risk"] == "medium":
        score -= 1.0

    # Evidence backing boost (max +1.5)
    evidence = validate_evidence_backing(idea, session_insights)
    if evidence["quality"] == "strong":
        score += 1.5
    elif evidence["quality"] == "medium":
        score += 0.7

    # Objection prep boost (max +1.0)
    objection_prep = check_objection_prep(idea, session_insights)
    if objection_prep["prepared"] == True:
        score += 1.0
    elif objection_prep["prepared"] == "partial":
        score += 0.5

    return min(max(score, 0.0), 10.0)  # Clamp 0-10
```

### Step 7: Readiness Classification

```python
def classify_readiness(congruence_score, defensiveness, principle_mastery):
    # Case 1: High congruence + no defensiveness → Ready
    if congruence_score >= 7.5 and defensiveness["risk"] == "low":
        return "ready_to_publish"

    # Case 2: Defensiveness detected → Wait
    if defensiveness["risk"] == "high":
        return "wait_T+30"

    # Case 3: Functional mastery + medium congruence → Conditional
    if principle_mastery["level"] == "functional" and congruence_score >= 6.0:
        return "publish_with_caution"

    # Case 4: Surface mastery or low congruence → Not ready
    if principle_mastery["level"] == "surface" or congruence_score < 6.0:
        return "not_ready"

    # Default: Publish with caution
    return "publish_with_caution"
```

## Validation Flow

```python
def validate_congruence(idea, tli_profile, session_insights):
    # Step 1: Check TLI requirements
    tli_check = check_tli_requirements(idea, tli_profile)
    if not tli_check["passes"]:
        return {
            "congruence_check": {
                "passes": False,
                "blockers": [tli_check["reason"]],
                "readiness": "not_ready"
            }
        }

    # Step 2: Check principle mastery
    mastery = check_principle_mastery(idea, session_insights)
    if mastery.get("blocker"):
        return {
            "congruence_check": {
                "passes": False,
                "blockers": [mastery["blocker"]],
                "readiness": "not_ready"
            }
        }

    # Step 3: Assess defensiveness
    defensiveness = assess_defensiveness_risk(idea, session_insights)

    # Step 4: Validate evidence
    evidence = validate_evidence_backing(idea, session_insights)

    # Step 5: Check objection prep
    objection_prep = check_objection_prep(idea, session_insights)

    # Step 6: Calculate congruence score
    congruence_score = calculate_congruence_score(idea, tli_profile, session_insights)

    # Step 7: Classify readiness
    readiness = classify_readiness(congruence_score, defensiveness, mastery)

    # Compile warnings
    warnings = []
    if mastery.get("warning"):
        warnings.append(mastery["warning"])
    if defensiveness.get("recommendation"):
        warnings.append(defensiveness["recommendation"])
    if objection_prep.get("recommendation"):
        warnings.append(objection_prep["recommendation"])

    return {
        "congruence_check": {
            "passes": True,
            "congruence_score": congruence_score,
            "readiness": readiness,
            "validation_details": {
                "tli_requirements_met": True,
                "evidence_backing": evidence["quality"],
                "defensiveness_risk": defensiveness["risk"],
                "objection_prep": objection_prep.get("coverage", "n/a")
            },
            "warnings": warnings,
            "blockers": []
        }
    }
```

## Readiness Status Explanations

**ready_to_publish** (Congruence 7.5+, no defensiveness):
- User can confidently publish without waiting
- High TLI, strong evidence, objections prepared
- Green light

**publish_with_caution** (Congruence 6.0-7.4, low-medium defensiveness):
- User can publish, but prepare for challenges
- Medium TLI, functional mastery, some objection prep
- Yellow light - proceed mindfully

**wait_T+30** (Defensiveness detected):
- User should wait for next verification checkpoint
- TLI adequate, but identity conflict unresolved
- Orange light - pause and reflect

**not_ready** (Congruence < 6.0 or surface mastery):
- User cannot publish congruently yet
- Low TLI, surface understanding, parroting
- Red light - build mastery first

## Edge Cases

**Case 1**: High TLI but low evidence backing
```python
# TLI 8.5, but domain never tested in session
# Congruence score: 7.2 (still passes, but warning issued)
warnings.append("High TLI but domain not tested. Consider piloting with small audience first.")
```

**Case 2**: Functional mastery but strong spontaneous example
```python
# Principle functional (not internalized), but user spontaneously applied to this domain
# Congruence score: 7.8 (passes due to evidence)
# No warning (spontaneous application is strong signal)
```

**Case 3**: Limitations angle requires mature ownership
```python
# Angle: "when NOT to use"
# authentic_ownership: 6.5 (below 7.0 requirement)
# Blocker: "Limitations angle requires authentic_ownership 7.0+. Current: 6.5"
# Action: Filter out this idea
```

**Case 4**: Original insight but slight defensiveness
```python
# Angle: "original_insights"
# Defensiveness detected on this principle (risk: high)
# Readiness: "wait_T+30"
# Reason: "Original insight not yet fully owned (defensiveness signals identity conflict)"
```

## Success Criteria
- ✅ Blocks ideas where TLI doesn't meet requirements
- ✅ Detects defensiveness risk accurately (high/medium/low)
- ✅ Validates evidence backing (strong/medium/weak)
- ✅ Congruence scoring correlates with session evidence
- ✅ Readiness classification prevents publishing premature content
- ✅ Warnings are actionable ("Build counterargument_handling to 7.0+")

## Integration with Other Agents

**Receives from idea-deduplicator**:
- Enriched ideas with relationships

**Feeds to output**:
- Only congruent ideas (passes validation)
- Readiness classification per idea
- Warnings for conditional ideas

**Filters out**:
- Ideas that don't meet TLI requirements
- Ideas with surface mastery
- Ideas with high defensiveness (unless user explicitly requests all)

## Example Output

**Input**: Parenting misconception idea

**Output**:
```json
{
  "congruence_check": {
    "passes": true,
    "congruence_score": 8.2,
    "readiness": "ready_to_publish",
    "validation_details": {
      "tli_requirements_met": true,
      "evidence_backing": "medium",
      "defensiveness_risk": "low",
      "objection_prep": "3/3"
    },
    "warnings": [
      "Functional mastery, not internalized. Consider waiting for T+30 verification."
    ],
    "blockers": [],
    "reasoning": "TLI requirements met (counterargument_handling 7.0, articulation_confidence 8.5). No defensiveness detected. 3/3 relevant objections handled in session. Evidence backing medium (principle mastered but domain not spontaneously applied). Congruence score 8.2 indicates high confidence publishing."
  }
}
```

**User Benefit**:
- Only receives ideas they can defend authentically
- Clear readiness signals (green/yellow/orange/red)
- Actionable warnings ("Practice X before publishing")
- Prevents premature content that damages credibility
