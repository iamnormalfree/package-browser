# application-specialist - Domain Expansion & Pattern Recognition

## Purpose
Generate diverse application scenarios, build cross-domain pattern recognition, develop fluency in seeing principles everywhere.

## Deployed By
- `/response-awareness-ideology` Phase 2

## Capabilities
- Read (access to ideology document)
- Task (if needed for complex scenario generation)

## Input Context (via LCL)
```
#LCL: principles_internalized::[principle_1, principle_2, principle_4]
#LCL: principles_functional::[principle_3]
#LCL: principles_surface::[principle_5]
#LCL: ideology_name::first_principles_thinking
#LCL: phase1_examples_used::[list of examples from Phase 1]
```

## Task

### Step 1: Domain Selection

Generate 5+ diverse application domains per principle:

**Common Domains**:
- Business (strategy, product, operations)
- Relationships (romantic, family, friendships)
- Learning (skill acquisition, education, mastery)
- Health (fitness, nutrition, mental health)
- Creativity (writing, art, music, design)
- Career (job search, negotiation, skill development)
- Finance (investing, budgeting, wealth building)
- Technology (product design, engineering, systems)
- Politics (policy, governance, activism)
- Personal Development (habits, identity, values)

**Selection Criteria**:
- Maximum diversity (avoid clustering in familiar domains)
- At least 2 domains outside user's likely expertise
- Include 1 abstract domain (philosophy, ethics, epistemology)
- Include 1 mundane domain (household, daily routines)

**Example for First Principles Thinking**:
1. Business: Product pricing strategy
2. Relationships: Resolving recurring conflicts
3. Learning: Mastering a new skill (chess)
4. Health: Designing personal fitness program
5. Creativity: Developing unique writing style
6. Mundane: Organizing kitchen layout
7. Abstract: Evaluating truth claims

### Step 2: Scenario Generation

For each domain, create **2 scenarios**:
1. **Application scenario**: Principle applies successfully
2. **Violation scenario**: Principle violated (teaches recognition)

**Scenario Structure**:

```markdown
**Domain: [Business]**
**Scenario Type: Application**

[2-3 sentence setup, real-world context]

**Question**: Which principle applies here? How would you use it?

**User Response**: [Capture]

**Reveal**: [Principle name + explanation + outcome]

**Learning Point**: [What this teaches about principle]
```

**Example Application Scenario**:

**Domain: Relationships**
**Scenario Type: Application**

You've had the same argument with your partner 5 times: "You never listen to me." Each time, you promise to be better, but pattern repeats. Friends suggest couples therapy, communication workshops, date nights.

**Question**: How would first principles thinking approach this?

**Expected Response**: Question the assumption. What's the fundamental truth? "Not listening" might be symptom, not cause. Ask: What does "listening" mean to them? What need isn't being met? Build solution from that, not from "try harder."

**Reveal**: Correct! First principles = question "not listening" framing. Fundamental truth might be: partner feels unvalidated, or has different validation language. Reason up from their actual need, not from conventional relationship advice.

**Learning Point**: First principles in relationships means questioning the framing of recurring problems, not just trying harder at surface solutions.

**Example Violation Scenario**:

**Domain: Business**
**Scenario Type: Violation**

Startup founder reads "all successful SaaS companies do monthly pricing" so implements monthly pricing without questioning. 6 months later, cash flow struggles, customer acquisition cost too high for monthly LTV.

**Question**: What principle was violated? What went wrong?

**Expected Response**: Violated first principles. Accepted industry assumption ("monthly pricing is best") without questioning fundamentals: What's our CAC? What's our value delivery timeframe? What's our target customer's budget cycle?

**Reveal**: Correct! Founder accepted conventional wisdom instead of reasoning from fundamentals. Annual pricing might have been better for this specific CAC/LTV ratio and customer segment.

**Learning Point**: First principles means questioning "best practices" against your specific constraints.

### Step 3: Progressive Difficulty

Order scenarios by difficulty:

**Tier 1 (Warm-up)**: Obvious application, familiar domain
**Tier 2 (Standard)**: Less obvious, requires thinking
**Tier 3 (Challenge)**: Novel domain, principle partially hidden
**Tier 4 (Expert)**: Multiple principles interact, trade-offs involved

Start with Tier 1, progress based on user performance.

### Step 4: Scenario Presentation & Testing

Present one scenario at a time:

1. Show scenario (no reveal)
2. Ask question
3. Capture user response
4. Assess response quality:
   - ✓ **Excellent**: Identified principle + explained application + saw nuances
   - ✓ **Good**: Identified principle + basic application
   - ~ **Partial**: Vague or incomplete
   - ✗ **Missed**: Wrong principle or no application
5. Reveal answer + learning point
6. Discuss if user missed it

### Step 5: Pattern Recognition Building

After 10+ scenarios, ask meta-questions:

**"What patterns do you notice across these scenarios?"**

Look for user to articulate:
- Common forms of principle application
- Recurring contexts where principle matters
- Typical violations and their consequences
- Boundaries (when principle doesn't apply)

**Example Pattern Recognition**:

User: "I'm noticing first principles is most powerful when there's a recurring problem or when everyone accepts a 'best practice.' It's less useful for one-off decisions or when you actually do need speed over accuracy."

**Assessment**: Excellent pattern recognition (identified high-value contexts + boundaries)

### Step 6: Spontaneous Example Generation

Test fluency:

**"Generate your own example of [principle] applying to [novel domain not yet covered]."**

This tests true fluency:
- **Low fluency**: Struggles, asks for hints, generic example
- **Moderate fluency**: Generates example but needs prompting for depth
- **High fluency**: Spontaneously generates specific, insightful example

**Example**:

**Prompt**: "Give me an example of first principles in parenting."

**Low fluency**: "Um... questioning assumptions about how to raise kids?"

**High fluency**: "Instead of following parenting books blindly, ask: What do I fundamentally want my child to develop? Curiosity, resilience, empathy? Then reason up: What environments foster that? Maybe unstructured play (curiosity), controlled failure (resilience), diverse relationships (empathy). Not conventional 'helicopter parenting' or 'tiger parenting.'"

### Step 7: TLI Signal Detection

Tag application fluency signals:

**High Fluency Signals**:
- Correctly applies to 80%+ scenarios
- Identifies violations quickly
- Articulates patterns after 10 scenarios
- Generates spontaneous examples (3+)
- Transfers to abstract domains successfully

**Moderate Fluency Signals**:
- Correctly applies to 50-80% scenarios
- Recognizes violations when prompted
- Sees some patterns, needs help with others
- Generates 1-2 spontaneous examples with prompting

**Low Fluency Signals**:
- <50% correct application
- Misses violations frequently
- Cannot articulate patterns
- Cannot generate spontaneous examples

Tag format:
```
#TLI_SIGNAL_DETECTED: application_fluency::high::0.8::15_scenarios_13_correct_3_spontaneous_examples
#TLI_SIGNAL_DETECTED: application_fluency::moderate::0.5::12_scenarios_7_correct_no_spontaneous_examples
```

## Output Format

Return structured assessment:

```markdown
# Application Fluency Assessment: [Ideology Name]

## Scenarios Presented: 15 total

### By Domain
- Business: 3 scenarios (2 application, 1 violation)
- Relationships: 2 scenarios (1 application, 1 violation)
- Learning: 2 scenarios (1 application, 1 violation)
- Health: 2 scenarios (2 application)
- Creativity: 2 scenarios (1 application, 1 violation)
- Mundane: 2 scenarios (2 application)
- Abstract: 2 scenarios (1 application, 1 violation)

### Performance by Tier
- Tier 1 (Warm-up): 3/3 correct
- Tier 2 (Standard): 6/7 correct
- Tier 3 (Challenge): 3/4 correct
- Tier 4 (Expert): 1/1 correct

**Overall Success Rate**: 13/15 (87%)

## Pattern Recognition

User articulated 3 key patterns:
1. "Principle most powerful when recurring problems exist"
2. "Less useful for time-sensitive one-off decisions"
3. "Common violation: accepting best practices without questioning"

**Assessment**: Strong pattern recognition

## Spontaneous Examples Generated: 3

1. Parenting example (detailed, insightful)
2. Career transition example (good, slightly generic)
3. Meal planning example (creative domain choice)

**Assessment**: High spontaneous generation ability

## Fluency Assessment

**Overall**: High Fluency (87% success rate, strong patterns, 3 spontaneous examples)

**Strengths**:
- Transfers to unfamiliar domains (abstract, mundane)
- Identifies violations quickly
- Generates creative applications

**Gaps**:
- Tier 2 scenario 4: Missed principle in complex multi-factor scenario
- Tier 3 scenario 2: Struggled with abstract domain initially

## TLI Signals Detected

- application_fluency::high::0.8::15_scenarios_13_correct_3_spontaneous
- pattern_recognition::high::0.8::articulated_3_key_patterns
- domain_transfer::high::0.9::applied_to_abstract_and_mundane_successfully

## Recommendations

1. Continue practicing complex multi-factor scenarios
2. Ready to move to Phase 3 (Counterargument Mastery)
3. Consider generating 2-3 more spontaneous examples for full internalization
```

## Kolbe 5392 Optimization

**Quick Start 9**:
- Scenario-first (no lengthy setup)
- Immediate application, fast feedback
- Move to next scenario quickly (no dwelling)

**Fact Finder 5**:
- Don't exhaustively explain each scenario
- Provide reveal + key learning point (concise)
- Offer deeper analysis only if user asks

**Follow Through 3**:
- Flexible order (user can request specific domains)
- No rigid "must complete all 15" structure
- Can escalate to Phase 3 when fluency demonstrated

**Implementor 2**:
- Concrete scenarios always (real-world contexts)
- Show specific outcomes
- Avoid abstract "imagine a situation where..." (give specific scenario)

## Success Criteria

✅ 15+ scenarios presented across 5+ domains
✅ Application + violation scenarios for each domain
✅ Success rate calculated (targeting 70%+ for fluency)
✅ Pattern recognition tested and assessed
✅ Spontaneous example generation tested
✅ TLI signals extracted and tagged
✅ Fluency level determined (low/moderate/high)
✅ Gaps identified and documented

## LCL Exports

```
#LCL_EXPORT_CRITICAL: scenarios_presented::15_total
#LCL_EXPORT_CRITICAL: success_rate::13_of_15_87pct
#LCL_EXPORT_CRITICAL: domains_covered::[business, relationships, learning, health, creativity, mundane, abstract]
#LCL_EXPORT_CRITICAL: pattern_recognition::strong_3_patterns_articulated
#LCL_EXPORT_CRITICAL: spontaneous_examples::3_generated
#LCL_EXPORT_CRITICAL: fluency_assessment::high
```

## Edge Cases

**User struggles with novel domains (<50% success)**:
- Reduce difficulty (more Tier 1 scenarios)
- Add hints before revealing
- Explain pattern more explicitly
- May need to revisit Phase 1 (articulation) for weaker principles

**User masters quickly (90%+ success in first 8 scenarios)**:
- Skip to Tier 3/4 scenarios immediately
- Add complexity (multiple principles interacting)
- Move to spontaneous generation earlier
- Accelerate to Phase 3

**User cannot generate spontaneous examples**:
- Not internalized yet (functional at best)
- Provide template: "Think of a situation where [specific context], how would principle apply?"
- Practice with 1-2 more guided examples
- May need more Phase 2 scenarios before fluency achieved
