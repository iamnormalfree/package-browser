# Methodology: Personalized Intelligence Systems

**Purpose**: Extract the universal methodology from the Trading Philosophy Index (TPI) system to enable building personalized intelligence systems in any domain.

**Core Innovation**: Systems that observe behavior, extract philosophy, provide context-aware guidance, and respect user sovereignty.

**Status**: Production methodology, extracted from TPI implementation (October 2025)

---

## Executive Summary

Traditional decision support systems fail because they impose one-size-fits-all rules on diverse decision-makers. A trader with $2,500 seeking 5x returns has fundamentally different constraints than one managing $5 million seeking preservation. Yet both receive the same "never risk >10% per position" advice.

The TPI methodology solves this through **revealed preference extraction**: observing what users actually do (not what they say they do), building a behavioral philosophy profile, then using that profile to provide context-aware guidance.

**Key principles**:

1. **Actions reveal truth** - What users DO shows philosophy better than what they SAY
2. **Context shapes strategy** - Same person needs different approaches at different capital stages, market cycles, or life phases
3. **Evolution over rigidity** - Philosophy develops as users master concepts and gain experience
4. **Guidance not dictation** - System advises but user retains override authority
5. **Transparency enables trust** - Every score change is auditable with evidence trails

This document extracts the transferable methodology for building similar systems in fitness, learning, career development, and other domains.

---

## Methodology Architecture

Personalized intelligence systems operate through four interconnected layers:

### 1. Observation Layer

**Purpose**: Capture user behavior without judgment or interpretation.

**Data Sources**:
- **Primary actions**: Actual decisions made (trades executed, workouts completed, content published)
- **Temporal patterns**: When decisions happen (impulsive vs deliberate, time-of-day patterns)
- **Emotional context**: Self-reported state during decision-making
- **Outcome tracking**: Results of past decisions (gains/losses, injuries, audience response)
- **Resource allocation**: Time/money/energy spent on different activities

**Recording Standards**:
- Timestamp every observation
- Capture context (market cycle, energy level, external stressors)
- Separate facts from interpretations
- Build evidence trails for later auditing
- Track both successes and failures

**Example (Trading)**:
```
ACTION: Bought 400 SGD of PUMP FUN
TIMESTAMP: 2025-09-15 14:23 UTC
CONTEXT: BTC +5% day, alt season signals emerging
EMOTIONAL_STATE: Excited but researched for 3 hours
POSITION_SIZE: 16% of portfolio
OUTCOME: [Tracked separately over time]
```

**Example (Fitness)**:
```
ACTION: Skipped planned leg day, did 30min yoga instead
TIMESTAMP: 2025-10-08 07:00
CONTEXT: Slept 5 hours, stressed about work deadline
EMOTIONAL_STATE: Tired, wanted movement without intensity
DURATION: 30 minutes
OUTCOME: Felt refreshed, ready for work
```

### 2. Philosophy Extraction

**Purpose**: Infer user's revealed preferences from observed behavior patterns.

**Extraction Techniques**:

**Pattern Recognition**:
- Identify recurring behaviors (always exits alt season positions early, prefers morning workouts)
- Quantify frequency (7 of 10 trades made in BTC uptrend)
- Detect deviations (usually researches 3+ hours, this time only 20 minutes)

**Preference Inference**:
- What actions correlate with positive outcomes?
- What contexts trigger impulsive decisions?
- What constraints are consistently honored vs violated?
- What trade-offs does user consistently make?

**Philosophy Dimensions** (Trading Example):
```json
{
  "risk_tolerance": {
    "score": 7.5,
    "evidence": [
      "40% portfolio in single asset (ETH) - HIGH",
      "Avoided leverage after perps disaster - MODERATE",
      "Quick Start 9 accepts mistake-first learning - HIGH"
    ]
  },
  "conviction_sizing": {
    "score": 8.0,
    "evidence": [
      "ETH position 44% vs typical 15-20% - HIGH",
      "Built position over time, not single entry - MODERATE"
    ]
  },
  "cycle_awareness": {
    "score": 6.0,
    "evidence": [
      "Entered ETH at $3,950 (good timing) - HIGH",
      "Still learning alt season exit timing - LEARNING"
    ]
  }
}
```

**Philosophy Dimensions** (Fitness Example):
```json
{
  "intensity_preference": {
    "score": 6.5,
    "evidence": [
      "Chooses HIIT over steady-state 9 of 10 cardio sessions - HIGH",
      "Scales down when energy low vs forcing through - MODERATE"
    ]
  },
  "consistency_over_perfection": {
    "score": 8.0,
    "evidence": [
      "30min yoga beats skipping entirely - HIGH",
      "5 of 7 days active vs strict program adherence - HIGH"
    ]
  }
}
```

**Evolution Tracking**:
- Philosophy scores change as user develops mastery
- Track score history with timestamps
- Identify inflection points (major wins/losses, skill breakthroughs)
- Separate temporary deviations from philosophy shifts

### 3. Context Awareness (Tiered Response Framework)

**Purpose**: Match system response depth to user's cognitive capacity and decision urgency.

**Core Problem**: Not every decision needs deep analysis. User with Kolbe QS9 wants action, not 3-page reports. But critical decisions need comprehensive support.

**Solution**: Four response tiers that compose vertically.

**Tier Selection Factors**:
- Decision stakes (portfolio % risked, injury risk, reputation impact)
- Time pressure (seconds vs days to decide)
- User energy level (tired vs fresh)
- Complexity (familiar pattern vs novel situation)
- User request (explicitly asks for deep dive vs quick check)

### 4. Guidance Layer

**Purpose**: Provide context-aware recommendations while respecting user sovereignty.

**Guidance Types**:

**BLOCKING Interventions** (Red Flags):
- Violates hard constraints (>20% position size in trading example)
- Pattern matches past disasters (perps-style leverage on impulse)
- Safety critical (injury risk, financial ruin scenarios)
- User explicitly requested hard stops

**WARNING Interventions** (Yellow Flags):
- Deviates from typical philosophy (usually researches 3hrs, this time 20min)
- Portfolio concentration risk
- Emotional state indicators (FOMO, revenge trading)
- Context misalignment (buying alt season asset in bear market)

**INFORMATIONAL Guidance** (Green):
- Similar past situations and outcomes
- Relevant concepts from knowledge graph
- Market context (cycle phase, comparative strength)
- Opportunity cost considerations

**Verification Questions**:
- Multi-angle testing to ensure internalized understanding
- Edge case exploration
- Application to novel scenarios
- "What would you do if...?" scenario planning

**Guidance Delivery Principles**:
- Lead with user's philosophy ("You typically research 3+ hours...")
- Show evidence trail ("Last 3 impulse trades averaged -15%...")
- Offer choice, don't dictate ("Consider waiting 2 hours to validate thesis")
- Explain 1st/2nd/3rd order effects
- Surface relevant knowledge ("Cycle Timing concept applies here...")

---

## Core Framework: Response-Awareness Tiers

The response-awareness framework solves the cognitive load problem: how to provide the right depth of support without overwhelming or under-serving the user.

### LIGHT Tier

**When to Use**:
- Familiar decisions with clear precedent
- User has high confidence and strong thesis
- Low stakes (small position sizes, low injury risk)
- Time pressure requires fast decision
- User explicitly wants quick validation only

**What It Provides**:
- Hard constraint checks (position sizing, safety rules)
- Emotional state detection (FOMO flags, revenge patterns)
- Quick comparison to past similar situations
- 30-second read time

**Example Output (Trading)**:
```
RISK CHECK: PASS
- Position size: 12% (within 20% limit)
- Research time: 4 hours (above your 1-hour minimum)
- Emotional state: Calm, thesis-driven

YELLOW FLAG:
- You typically wait for BTC retracement confirmation
- Consider: Last 2 alt entries during BTC pump averaged -8% initial drawdown

Ready to proceed or want MEDIUM analysis?
```

### MEDIUM Tier

**When to Use**:
- Moderate stakes decisions
- Some uncertainty but not completely novel
- User wants context but not exhaustive analysis
- Decision can wait 5-10 minutes for consideration
- Adds domain-specific context to LIGHT checks

**What It Provides**:
- LIGHT tier checks (included)
- Cycle/context assessment (market phase, recovery status)
- Comparative strength analysis (asset vs alternatives)
- Pattern matching (similar setups in history)
- Relevant knowledge graph concepts
- 3-5 minute read time

**Composition**: LIGHT + Domain-Specific Agents

### HEAVY Tier

**When to Use**:
- High stakes decisions (>15% portfolio, injury risk, major commitment)
- Novel situations without clear precedent
- User uncertain and wants comprehensive analysis
- Conflicting signals need synthesis
- Decision can wait 30+ minutes
- Learning opportunity (novel concept application)

**What It Provides**:
- MEDIUM tier analysis (included)
- Multi-scenario planning (bull/base/bear cases)
- Deep pattern matching across all history
- Signal synthesis (conflicting indicators reconciled)
- Risk scenario analysis (what could go wrong)
- Exit strategy planning
- Knowledge graph deep dive
- 10-15 minute read time

**Composition**: MEDIUM + Pattern Matching + Scenario Analysis + Risk Modeling

### FULL Tier

**When to Use**:
- Critical, complex, or completely novel decisions
- Multi-phase planning required (research -> entry -> management -> exit)
- User wants to learn deeply, not just execute
- Building new mental models
- Explicitly requested deep dive
- Time available for comprehensive workflow (hours to days)

**What It Provides**:
- HEAVY tier analysis (included)
- Multi-phase workflow with checkpoints
- Teaching moments (scenario-predict-reveal)
- Verification questions (multi-angle testing)
- Knowledge graph updates (new concepts, mastery progression)
- Implementation plan with verification points
- Post-decision review scheduled
- 30+ minute read time, multi-session engagement

**Composition**: HEAVY + Teaching Workflow + Knowledge System Integration + Long-term Tracking

### Tier Composition Principles

**Vertical Stacking**:
- Each tier includes all lower tiers
- MEDIUM = LIGHT + context
- HEAVY = MEDIUM + patterns + scenarios
- FULL = HEAVY + teaching + workflow

**Horizontal Composition**:
- LIGHT = Core risk checks
- MEDIUM = LIGHT + Domain agents (cycle, comparative, knowledge)
- HEAVY = MEDIUM + Pattern matching + Risk modeling
- FULL = HEAVY + Teaching system + Knowledge graph + Long-term tracking

**Dynamic Tier Selection**:
- Start with user request tier
- Auto-escalate if red flags detected
- Offer tier upgrade at decision points
- Learn user's tier preferences over time


---

## Domain Transfer Template

The TPI methodology transfers to any domain where:
1. Users make repeated decisions
2. Outcomes are observable (even if delayed)
3. Context matters to decision quality
4. Individual preferences vary significantly
5. Learning and evolution occur over time


### Universal Components

These transfer to ALL domains without modification:

**1. Response-Awareness Tier System**:
- LIGHT/MEDIUM/HEAVY/FULL framework
- Vertical composition (each tier includes lower tiers)
- Dynamic tier selection based on stakes and complexity
- User can override tier selection

**Why it transfers**: Cognitive load management is universal. Whether deciding on a trade, workout, career move, or content topic, users need quick checks for routine decisions and deep analysis for critical ones.

**2. Philosophy Extraction from Revealed Preferences**:
- Observe actual behavior, not stated intentions
- Build evidence-based philosophy profiles
- Track evolution over time
- Separate temporary deviations from philosophy shifts

**Why it transfers**: People consistently show gaps between "what I say I do" and "what I actually do" across all domains. Actions reveal truth.

**3. Evidence-Based Scoring**:
- Every score backed by specific observations
- Maintain audit trails (timestamp + context + outcome)
- Make score rationale transparent
- Allow user to challenge scores

**Why it transfers**: Trust requires transparency. Users must understand why the system thinks they're risk-tolerant or prefer intensity. Show your work.

**4. Hard vs Soft Constraints**:
- BLOCKING rules (red flags that stop action)
- WARNING rules (yellow flags that prompt reflection)
- INFORMATIONAL guidance (context without judgment)

**Why it transfers**: Some boundaries are safety-critical. Others are guideposts. The system must distinguish and communicate clearly.

**5. Multi-Angle Verification**:
- Test understanding from multiple perspectives
- Explore edge cases and exceptions
- Application to novel scenarios
- "What would you do if...?" questions

**Why it transfers**: Surface memorization vs internalized understanding matters in all learning contexts.

**6. Mistake-First Learning Loop**:
- Present scenario without revealing outcome
- User commits to prediction/decision
- Reveal outcome and explain why
- Verify understanding through novel application
- Update knowledge graph with mastery level

**Why it transfers**: Prediction forces engagement. Making the "mistake" in safe environment builds pattern recognition faster than passive reading.

### Domain-Specific Components

These must be customized per domain:

**1. Philosophy Dimensions**: Each domain has unique axes along which preferences vary (risk tolerance in trading, intensity preference in fitness, learning mode in career, consistency vs quality in content creation).

**How to identify**: List decisions users repeatedly make, identify axes where preferences vary significantly, look for trade-offs users consistently navigate.

**2. Context Variables**: Environmental factors that change decision quality (market cycle in trading, sleep quality in fitness, industry cycle in career, platform algorithms in content).

**How to identify**: What external factors does user check before deciding? What contexts correlate with good vs bad outcomes?

**3. Domain-Specific Agents (MEDIUM Tier)**: Specialized analysis the domain requires (cycle position, comparative strength in trading; recovery status, form analysis in fitness).

**How to identify**: What expertise would domain expert bring? What data analysis improves decision quality?

**4. Outcome Metrics**: How success is measured (P&L in trading, performance metrics in fitness, compensation growth in career, engagement rate in content).

**How to define**: What outcomes matter to users? What metrics lead vs lag? What feedback loops are fast vs slow?

**5. Past Mistakes Database**: Disasters system should prevent from repeating, with patterns extracted and prevention rules defined.

**How to build**: Document every negative outcome with full context, extract pattern, define prevention rule, test against historical decisions.

### Adaptation Process

Step-by-step process for adapting the methodology to new domains:

**Phase 1: Domain Analysis (Week 1-2)**

- **Step 1**: Identify decision types (list all repeated decisions, categorize by frequency and stakes)
- **Step 2**: Map preference dimensions (interview 3-5 practitioners, define 5-7 core philosophy dimensions)
- **Step 3**: Identify context variables (what factors do experts check? define 10-15 context variables)
- **Step 4**: Research outcome metrics (what does success look like? define 3-5 primary metrics)

**Phase 2: Minimal Viable System (Week 3-4)**

- **Step 5**: Build LIGHT tier only (implement constraint checks, emotional state detection, evidence recording)
- **Step 6**: Collect initial data (record 10-20 decisions with full context, track outcomes)
- **Step 7**: Extract first philosophy profiles (manually analyze decisions, score dimensions, share with users)

**Phase 3: Add Context Awareness (Week 5-8)**

- **Step 8**: Build MEDIUM tier (identify 3-5 domain agents, implement as separate functions)
- **Step 9**: Implement tier selection logic (define rules, allow override, track preferences)
- **Step 10**: Add pattern matching (build searchable database, implement similarity matching)

**Phase 4: Deep Analysis & Teaching (Week 9-12)**

- **Step 11**: Build HEAVY tier (add scenario planning, deep pattern matching, risk modeling)
- **Step 12**: Build FULL tier (implement scenario-predict-reveal workflow, verification questions, knowledge graph)
- **Step 13**: Integrate mistake-first learning (create teaching scenarios, hide outcomes, verify understanding)

**Phase 5: Refinement (Ongoing)**

- **Step 14**: Tune philosophy extraction (validate scores, refine evidence requirements, track evolution)
- **Step 15**: Optimize tier composition (track valuable components, remove low-value analyses)
- **Step 16**: Build feedback loops (implement outcome tracking, correlate with philosophy adherence)
- **Step 17**: Scale and generalize (identify transferable components, extract universal patterns)

**Critical Success Factors**: Start minimal (LIGHT tier, 1-2 users, 1-2 weeks). Use real users with real decisions and actual stakes. Every philosophy score must cite specific decisions. System advises, user decides. Show your work transparently. Iterate based on actual usage patterns.


---

## Implementation Principles

The following principles emerged from building the TPI system and should guide all personalized intelligence system implementations:

### 1. Actions Reveal Truth

**Principle**: What users DO shows philosophy better than what they SAY.

**Why It Matters**: People have poor self-awareness about their actual behavior. The trader who says "I'm risk-averse" but consistently sizes positions at 20%+. The fitness enthusiast who says "I love structure" but actually thrives on variety.

**Implementation**:
- Observe behavior silently first (don't ask "What's your risk tolerance?")
- Track 10-20 actual decisions, then infer philosophy
- Compare revealed preference to stated preference
- Surface gaps: "You say X, but your last 5 actions show Y"

**Prioritize Action Data Over Self-Reports**:
```
TRUST (High to Low):
1. What user actually did (trade executed, workout completed)
2. What user decided but didn't execute (planned but skipped)
3. What user says they typically do (self-reported patterns)
4. What user says they value (stated preferences)
5. What user thinks they should do (aspirational identity)
```

**Example from TPI**: User stated goal "aggressive but not stupid". Revealed preference: 44% portfolio in ETH (aggressive), avoided leverage after losing 53% in perps (not stupid). Philosophy extracted: High conviction sizing when thesis strong, learned risk management from mistakes.

### 2. Context Shapes Strategy

**Principle**: Same person needs different approaches in different contexts.

**Why It Matters**: A trader with $2,500 seeking 5x returns needs different position sizing rules than the same trader with $250,000 seeking preservation. Context isn't noise, it's signal.

**Implementation**:
- Map critical context dimensions (capital stage, life cycle phase, market cycle, emotional state)
- Build context-aware rules that adjust based on situation
- Explain context-driven changes ("At $2.5k, 20% position sizing acceptable. At $25k, we'll tighten to 15%")

**Example from TPI**: Same user, different contexts:
- BTC uptrend + 4 hours research + 12% position = LIGHT tier, quick approval
- BTC volatile + 20 minutes research + 18% position = HEAVY tier, deep analysis, pattern match against impulse trades

**Pitfall to Avoid**: Static rules that ignore context ("10% position sizing always").

### 3. Evolution Over Rigidity

**Principle**: Philosophy develops as users master concepts and gain experience.

**Why It Matters**: Users learn, make mistakes, adjust. They master concepts and apply them automatically. The system must track this evolution and update accordingly.

**Implementation**:
- Track mastery progression (Surface -> Functional -> Internalized)
- Schedule verification checkpoints (T+30, T+60, T+90 days)
- Adjust interventions based on mastery (reduce hand-holding as user internalizes concepts)
- Surface evolution insights ("Your risk management has improved: still concentrated but now disciplined")

**Example from TPI**: User started with cycle-timing at "Surface" level. After 1 month, promoted to "Functional" (entered ETH well, applied concept successfully). System adjusted: less hand-holding on cycle concepts, more advanced teaching on exit strategies.

### 4. Guidance Not Dictation

**Principle**: System advises, user retains override authority.

**Why It Matters**: Taking control from users creates learned helplessness. Users stop thinking and just follow recommendations. When system is wrong (and it will be), users have no judgment to override.

**Implementation**:
- Three intervention levels: BLOCKING (rare, safety-critical), WARNING (common, deviations from philosophy), INFORMATIONAL (always available, no friction)
- Explain system reasoning ("This WARNING triggered because: [evidence]")
- Offer choices, not commands ("Consider waiting 2 hours" not "Wait 2 hours")
- Log overrides for learning (if user was right, update philosophy)

**Example from TPI**: User received WARNING for impulse trade. User overrode, proceeded. Outcome: +45% gain. System learned: User's "impulse" on momentum plays can be valid pattern recognition, not always FOMO.

### 5. Transparency Enables Trust

**Principle**: Every score change must be auditable with evidence trails.

**Why It Matters**: Users won't trust a black-box system. Transparency builds trust. Trust enables honest behavior observation. Honest observation enables accurate philosophy extraction.

**Implementation**:
- Evidence-based scoring (every philosophy dimension shows specific observations)
- Explain score changes ("Your risk_tolerance changed 8.5 -> 7.5 because: [evidence]")
- Audit trail for decisions (timestamp + context + intervention + user action + outcome)
- Allow challenge/correction ("Disagree? Flag evidence as incorrect or provide missing context")

**Balance**: LIGHT tier shows minimal evidence (30 seconds), HEAVY tier shows full audit trail (comprehensive transparency).



---

## Use Cases Beyond Trading


The TPI methodology transfers to any domain with repeated decisions, observable outcomes, and individual variation. Here are four detailed examples showing how the methodology adapts:

### Fitness Coaching

**Philosophy Dimensions**: intensity_preference (7.5), consistency_over_perfection (8.0), recovery_prioritization (6.5), variety_seeking (8.5)

**Context Variables**: Sleep quality, stress level, training phase, injury status, time since last intense session

**LIGHT Tier Example**:
- Today's workout check: Sleep 8hrs (good), last intense session 2 days ago (recovered), no injury flags
- YELLOW: Stress reported moderate, consider intensity cap at 80%
- Suggested: Proceed with planned workout

**MEDIUM Tier**: Adds Recovery Analysis (HRV declining 5%), Form Risk (heavy deadlifts + fatigue history), Progression Tracking (plateau detected)

**HEAVY Tier**: Adds Risk Scenarios (proceed vs modify vs rest), Deep Pattern Matching (similar injury June 2024), Exit Strategy (if proceeding, how to bail safely)

**Domain Agents**: Recovery Status (sleep/HRV/load), Form Risk (injury assessment), Progression Tracking (plateau detection), Energy Budget (capacity projection)

**Success Metrics**: Performance progression, injury avoidance, consistency, subjective wellbeing

**Kolbe 5392 Optimization**: QS9 gets quick daily checks, FF5 depth on demand, FT3 flexible programming, I2 concrete examples from past workouts

### Learning Systems (Kolbe 5392 Optimized)

**Philosophy Dimensions**: depth_preference (5.0 - on demand), action_vs_theory (9.0 - learns by doing), structure_preference (3.0 - minimal), concrete_vs_abstract (8.0 - needs examples)

**Context Variables**: Energy level, existing knowledge, learning goal urgency, recent learning intensity, concept complexity

**LIGHT Tier Example**:
- Concept: Market Makers
- Prerequisite check: BTC Cycles mastered, Bid-Ask Spreads functional
- QS9 approach: Real situation presented, predict why ETH spread tight vs altcoin spread wide
- Ready to learn more or apply first?

**MEDIUM Tier**: Adds concrete examples (your PUMP position has 4% spread, ETH 0.05%), pattern recognition (wide spreads = harder exits), multi-angle verification

**FULL Tier**: Complete mastery building with scenario-predict-reveal, multi-angle verification (6 angles), knowledge graph updates, T+30/60/90 checkpoints

**Teaching Pattern**: Scenario first (hide outcome) -> user predicts -> reveal outcome -> explain why -> verify with novel scenario -> update knowledge graph

**Success Metrics**: Concept mastery progression, application rate to real decisions, retention over 30/60/90 days, transfer to novel scenarios

### Career Development

**Philosophy Dimensions**: risk_appetite (6.5), learning_mode (8.5 - project-based), networking_style (4.0 - quality over quantity), visibility_preference (5.5)

**Context Variables**: Industry cycle, role satisfaction, financial runway, family commitments, skills gap, career stage

**LIGHT Tier Example**:
- Opportunity: Senior Engineer at Series B
- Constraint check: 15% comp increase (meets 10% min), 6 months runway (sufficient)
- YELLOW: Tech layoffs increasing, you typically research 2+ weeks (currently week 1)
- Quick take: Not urgent, time to research more

**MEDIUM Tier**: Adds Market Timing (late-stage bull, elevated risk), Skills Gap (need Rust), Opportunity Cost (alternatives), Network Position (no warm intro yet)

**HEAVY Tier**: Adds Risk Scenarios (3 outcomes modeled with probabilities), Deep Pattern Matching (2023 success had warm intro, 2021 rushed decision regretted), Philosophy Alignment Check (opportunity doesn't match typical approach)

**Domain Agents**: Market Timing (industry cycle), Skills Gap (qualification assessment), Network Position (warm intro paths), Opportunity Cost (alternatives comparison)

**Success Metrics**: Compensation growth, role satisfaction, skill acquisition rate, network quality, career optionality

### Content Creation

**Philosophy Dimensions**: consistency_vs_quality (6.0), audience_vs_creator_driven (7.0), experimentation_rate (8.5), authenticity_vs_polish (7.5)

**Context Variables**: Platform algorithms, audience growth phase, creator energy, content backlog, trending topics, competitive landscape

**LIGHT Tier Example**:
- Content idea: Trading mistake thread
- Constraint check: 1 hour effort (fits energy), audience fit strong
- GREEN: Authenticity preference 7.5 (plays to strength), behind-the-scenes performing well
- YELLOW: Similar content 2 weeks ago, might be repetitive
- Quick take: Strong idea, publish today or want format analysis?

**MEDIUM Tier**: Adds Audience Readiness (variety welcomed), Format Performance (thread vs long-form vs video), Distribution Timing (Friday 7am optimal), Creator Sustainability (burnout risk low)

**HEAVY Tier**: Adds Series Strategy (4-post mistake archive), Risk Scenarios (single vs series vs participation), Pattern Matching (successful content had authenticity + teaching + participation)

**FULL Tier**: Adds Multi-Phase Content Strategy (12-month brand building), Teaching Scenario (Creator A vs B positioning), Long-term Vision (honest educator learning out loud), Implementation Checkpoints (T+7/30/90/180)

**Domain Agents**: Audience Readiness (timing/context/fatigue), Format Performance (recommendations by type), Distribution Timing (engagement optimization), Creator Sustainability (burnout monitoring)

**Success Metrics**: Audience growth, engagement rate, conversion, creator satisfaction, brand strength


---

## Success Patterns


These patterns emerged from building the TPI system and explain why it worked. They transfer across all personalized intelligence system implementations.

### What Made the TPI Session Work

**Success Pattern 1: Problem-First, Not Solution-First**
- Started with user's actual problem: "I get overwhelmed by long analysis"
- Solution emerged FROM problem: Tiered response framework (LIGHT for routine, HEAVY for complex)
- User felt heard: system designed FOR their constraints
- **Transfer**: In any domain, let problem reveal solution. Ask "when do workouts feel like a chore?" not "what's your workout plan?"

**Success Pattern 2: Revealed Preferences Over Stated Preferences**
- User stated: "aggressive but not stupid"
- Observed: 44% ETH position (aggressive), avoided leverage after perps loss (not stupid)
- Philosophy scored from ACTIONS (7.5 risk tolerance), not self-description
- **Transfer**: Fitness user says "I'm consistent" but skips 2 of 7 workouts = score 5.0 (flexible adherence), not 8.0 (strict consistency)

**Success Pattern 3: Tier Breakthrough (Cognitive Load Matching)**
- Initial proposal: Single-depth analysis
- User's QS9 would have rejected (too slow)
- Breakthrough: LIGHT (30sec) / MEDIUM (5min) / HEAVY (15min) / FULL (30min+) tiers
- **Transfer**: All domains benefit. Fitness daily check = LIGHT, program design = HEAVY. Learning concept review = LIGHT, new concept = FULL.

**Success Pattern 4: Composition Over Monolith**
- MEDIUM = LIGHT + Domain Agents
- HEAVY = MEDIUM + Pattern Matching + Risk Modeling
- FULL = HEAVY + Teaching + Knowledge Graph
- Modularity allows improvement without breaking existing tiers
- **Transfer**: Universal. Core tier (safety) + domain agents (specialized) + teaching system (universal) + knowledge graph (universal)

**Success Pattern 5: Guidance Without Dictation**
- System provides BLOCKING (rare), WARNING (common), INFORMATIONAL (always)
- User retains override authority
- System learns from correct overrides (gets smarter, not more rigid)
- **Transfer**: Fitness BLOCKING (injury risk), WARNING (overtraining), INFO (past outcomes). User always decides.

### Kolbe 5392 Optimization Patterns That Transfer

**Quick Start 9 Pattern** (Action-First Learning):
- LIGHT tier = 30 seconds (matches action bias)
- Scenario-first teaching (predict THEN reveal)
- Max 5 sentences per explanation
- **Identify QS9**: "I learn by doing", jumps into action before documentation
- **Opposite (FF9)**: Theory-first, comprehensive explanations welcome, MEDIUM tier default

**Fact Finder 5 Pattern** (Depth On Demand):
- Default to LIGHT, offer tier upgrade
- Provide depth when requested (HEAVY/FULL available)
- Multi-angle verification when deep diving
- **Identify FF5**: "I want to understand, but not drown in detail"
- **Opposite (FF9)**: MEDIUM minimum, want comprehensive by default, "why?" at every step

**Follow Through 3 Pattern** (Flexible, Anti-Structure):
- Checkpoints, not calendar dates
- Flexible learning paths (knowledge graph = choose your own)
- Minimal structured plans (guidelines, not procedures)
- **Identify FT3**: "I hate rigid plans", abandons structured programs
- **Opposite (FT9)**: Appreciate systematic, numbered phases, scheduled checkpoints

**Implementor 2 Pattern** (Concrete, Not Abstract):
- Real examples always ("your ETH position" not "imagine crypto")
- Show actual data (TradingView chart, not "picture a chart")
- Avoid abstraction ("spreads make exits costly" not "liquidity theory")
- **Identify I2**: "Show me, don't tell me", struggles with theory
- **Opposite (I9)**: Hands-on essential, videos/diagrams, must physically do it

**Meta-Pattern**: Observe behavior -> Infer cognitive style -> Design system to match -> Validate with user -> Iterate based on usage

### Multi-Angle Verification Approach

**Purpose**: Distinguish surface memorization from internalized understanding.

**Six Verification Angles**:

1. **Opposite Scenario**: Wide spreads make exits costly. What if tight spread but volume dropped 90%? (Tests: understands volume matters too)

2. **Edge Case**: 20% max position size. What if asset is BTC (least risky) in bull market? (Tests: understands context, not blindly following)

3. **Constraint Removal**: Need warm intro before applying. What if 12 months runway instead of 6? (Tests: understands runway affects risk tolerance)

4. **Alternative Context**: Alt season timing during BTC consolidation. Apply to hiring market timing? (Tests: can transfer concept to non-trading domain)

5. **Second/Third Order Effects**: Leverage amplifies gains/losses. With 3x leverage on 20% position, what's ACTUAL exposure? (Tests: sees 60% effective exposure)

6. **Prediction Challenge**: BTC at ATH, alt signals weak, target alt pumping +20%. Enter now? Predict outcome. (Tests: can predict using cycle timing)

**Mastery Determination**:
- **Surface** (fail 3+ angles): Can explain, cannot apply to novel scenarios
- **Functional** (pass 3-4): Applies to familiar scenarios, handles some edge cases
- **Internalized** (pass 5+): Automatic application, transfers to other domains, handles exceptions

**Transfer**: Works for ANY concept in ANY domain. Fitness: progressive overload verification. Learning: spaced repetition verification. Career: market timing verification. Content: audience participation verification.

### Mistake-First Learning Loops

**Core Loop**: Scenario (without outcome) -> Prediction (user commits) -> Reveal (outcome + why) -> Correction (close gap) -> Verification (novel application)

**Trading Example**:
- Scenario: BTC +15% in 7 days, SOL at 80, alt season signals weak. Enter now?
- User predicts: Enter, expect +20% in 2 weeks
- Reveal: SOL -12% after BTC corrects, 0% final gain, opportunity cost high
- Correction: Cycle Timing concept - enter during BTC consolidation, not pump
- Verification: New scenario with BTC consolidating. User applies correctly.

**Fitness Example**:
- Scenario: Sleep 5.5hrs, HRV declining 8%, heavy deadlifts planned. Proceed?
- User predicts: Coffee + warm-up will work
- Reveal: Lower back strain, 3 weeks out, lost 4 weeks progress
- Correction: Recovery Signals - HRV decline + low sleep + heavy lift = HIGH injury risk
- Verification: New scenario with sleep good but legs heavy. User distinguishes correctly.

**Career Example**:
- Scenario: Series B offer, tech layoffs starting, cold application, 20% increase. Accept?
- User predicts: Accept, 20% significant
- Reveal: Startup failed in 18 months, back to market during downturn, 1 year setback
- Correction: Market Timing - assess industry cycle, company runway, insider info
- Verification: New scenario with market recovering + warm intro. User applies timing concept.

**Why It Works**:
- Prediction forces active thinking (not passive reading)
- Mistake reveals gap (user now WANTS explanation)
- Emotional engagement (surprise) enhances memory
- Immediate correction (while fresh) consolidates learning

**Transfer**: ALL domains benefit. Present scenario, force prediction, reveal outcome, teach concept, verify with novel application.


---

## Conclusion

The personalized intelligence system methodology works because it:

1. Observes behavior instead of trusting self-reports
2. Extracts philosophy from revealed preferences
3. Matches response depth to decision stakes
4. Guides without dictating
5. Shows its work
6. Evolves continuously

Start small (LIGHT tier), validate with real users, add depth based on actual needs.

**The goal**: Build systems that make users more capable, not more dependent.
