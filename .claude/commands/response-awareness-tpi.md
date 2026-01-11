# /response-awareness-tpi - TPI Reflection & Learning

## Purpose
Interactive teaching session about your Trading Philosophy Index (TPI) profile, helping you understand your revealed trading preferences and explore strategic implications.

**Not a standalone system** - this is a teaching wrapper around your existing TPI data.

## Usage
```bash
# View current TPI profile with explanations
/response-awareness-tpi

# Understand specific axis
/response-awareness-tpi velocity
/response-awareness-tpi timing

# Explore implications
/response-awareness-tpi implications
/response-awareness-tpi strategies

# Compare to archetypes
/response-awareness-tpi compare

# Analyze world events (NEW)
/response-awareness-tpi events
/response-awareness-tpi events "US election 2024"

# Or ask naturally (no "events" keyword needed)
/response-awareness-tpi what's happening with bitcoin today?
/response-awareness-tpi should I worry about the war?
/response-awareness-tpi how does the election affect my thesis?
```

---

## What This Does (NOT Redundant)

### 1. Socratic Exploration of Scores
**Existing**: `tpi-summary.md` shows VELOCITY=85
**This adds**: "Your velocity score is 85. Let's explore why..."

Teaching format:
- "Here's a scenario where someone with velocity=85 would act differently than velocity=30..."
- "Your score suggests you prioritize [X]. Do you consciously believe this, or was it surprising?"
- "Given velocity=85, what happens if capital grows 10x? Should the score change?"

**Purpose**: Help you **internalize** what the numbers mean through Kolbe QS9-optimized scenarios.

---

### 2. Strategy Implications Teaching
**Existing**: TPI adjusts risk thresholds automatically
**This adds**: "Given your TPI profile, here are strategies suited vs unsuited for you..."

Teaching examples:
- **Velocity=85, Focus=78, Timing=91** → "Your profile suggests concentrated conviction plays in cycle windows. Let's explore how to execute this..."
- **Crowd=35 (contrarian)** → "You accumulate during fear. Here's how to avoid being TOO early..."

**Purpose**: Translate TPI scores into **actionable strategic insights** through teaching, not just passive numbers.

---

### 3. Archetype Comparison (Pattern Recognition)
**Existing**: TPI gives you raw scores
**This adds**: "Your profile matches the 'Cycle Sniper' archetype 87%..."

Defined archetypes:
- **Cycle Sniper**: High timing, high velocity, contrarian, concentrated (you likely match this)
- **Momentum Surfer**: High signal, high crowd, diversified, time-agnostic
- **Value Accumulator**: Low velocity, low signal (fundamental), contrarian, patient
- **Adaptive Rotator**: Low focus, high signal, momentum-following, frequent rebalancing

**Purpose**: Give you **reference points** and **historical examples** of traders with similar profiles.

---

### 4. Gap Identification (Prerequisites)
**Existing**: TPI tracks what you DO
**This adds**: "Your TPI suggests aggressive cycle timing, but you haven't mastered 'macro-liquidity' concept yet..."

Gap analysis:
- High timing score (91) but low mastery of liquidity cycles → **recommend concept learning**
- High velocity (85) but no risk management concepts internalized → **warning about blind spots**
- Contrarian bias (crowd=35) but no experience with "capitulation indicators" → **suggest teaching session**

**Purpose**: Ensure your **concept mastery** supports your **behavioral philosophy**.

---

### 5. Recalibration Reflection (Milestone Prompts)
**Existing**: TPI auto-detects recalibration triggers
**This adds**: "Your portfolio just doubled. Let's reflect on whether your velocity=85 is still appropriate..."

Guided reflection:
- "At $2.5k, velocity=85 made sense for asymmetric plays. At $5k, do you still need that aggression?"
- "You're now in late bull cycle. Your timing=91 suggests you adjust strategy. What changes?"
- "You made a major mistake. Let's explore whether it contradicts your TPI, or confirms a blind spot..."

**Purpose**: Turn automatic triggers into **conscious strategic evolution** through teaching.

---

## Command Routing Logic

### Argument Detection
```python
argument = user_input.lower()

if not argument or argument == "profile":
    mode = "FULL_PROFILE_EXPLANATION"
    # Read tpi-summary.md, explain each axis with scenarios

elif argument in ["velocity", "signal", "crowd", "focus", "timing"]:
    mode = "SINGLE_AXIS_DEEP_DIVE"
    axis = argument
    # Teach what this axis means, why score is X, implications

elif argument == "implications" or argument == "strategies":
    mode = "STRATEGIC_IMPLICATIONS"
    # Given your TPI profile, what strategies work vs don't work

elif argument == "compare" or argument == "archetypes":
    mode = "ARCHETYPE_COMPARISON"
    # Match your profile to 5-7 trader archetypes, show examples

elif argument == "gaps" or argument == "prerequisites":
    mode = "GAP_IDENTIFICATION"
    # Cross-reference TPI scores with concept mastery, identify learning gaps

elif argument == "recalibrate" or argument == "reflect":
    mode = "RECALIBRATION_REFLECTION"
    # Guided reflection session (usually triggered automatically, but user can request)

elif argument == "events" or argument.startswith("events "):
    mode = "WORLD_EVENTS_ANALYSIS"
    # Analyze geopolitical/macro events through TPI lens
    # Optional: Specific event in argument (e.g., "events US election 2024")
    event_query = argument.replace("events ", "").strip() if " " in argument else None

else:
    # Check if conversational question contains event/news keywords
    event_keywords = [
        "happening", "news", "election", "war", "fed", "policy", "crisis",
        "event", "impact", "affect", "worry", "concern", "market", "bitcoin",
        "price", "crash", "pump", "dump", "should i", "what about"
    ]

    if any(keyword in argument.lower() for keyword in event_keywords):
        mode = "WORLD_EVENTS_ANALYSIS"
        # Treat entire question as event query for natural language processing
        event_query = argument
    else:
        mode = "CONVERSATIONAL"
        # Treat as open-ended question about TPI
```

---

## Teaching Workflow (Using response-awareness-teach Framework)

### Step 1: Load TPI Context
```
Read: portfolio/trading-philosophy-index.json
Read: portfolio/tpi-summary.md
Read: portfolio/tpi-extraction-log.md (last 5 entries)
Read: concepts/knowledge-graph.json (for gap analysis)
```

### Step 2: Route to Teaching Mode
Based on argument, select appropriate teaching strategy:

**FULL_PROFILE_EXPLANATION**:
- Present each axis score
- Explain what it means in concrete scenarios
- Ask verification questions (mistake-first: "If you had velocity=30 instead, what would you do differently here?")

**SINGLE_AXIS_DEEP_DIVE**:
- Focus on one axis (e.g., VELOCITY)
- Historical context: "Here's how this score evolved from 50 to 85..."
- Scenario exploration: "Let's test this score with 3 scenarios..."
- Blind spot probing: "When would velocity=85 get you in trouble?"

**STRATEGIC_IMPLICATIONS**:
- Synthesize TPI profile into strategic recommendations
- Present 3-5 strategies **suited** to profile
- Present 3-5 strategies **unsuited** to profile
- Teach execution: "Given your profile, here's how to execute [strategy]..."

**ARCHETYPE_COMPARISON**:
- Calculate similarity to 5-7 predefined archetypes
- Present closest match (e.g., "87% Cycle Sniper")
- Show historical examples of this archetype
- Teach: "Cycle Snipers typically succeed by [X], but fail when [Y]..."

**GAP_IDENTIFICATION**:
- Cross-reference TPI scores with concept mastery
- Identify mismatches (high score but low concept mastery)
- Recommend concept learning queue
- Teach: "To support your timing=91, you should master these 3 concepts..."

**RECALIBRATION_REFLECTION**:
- Detect which trigger occurred (portfolio milestone, cycle shift, mistake, etc.)
- Present guided reflection questions
- Use mistake-first scenarios to test if scores should adjust
- Update TPI manually if user explicitly decides to recalibrate

---

## Integration with Existing Systems

### Does NOT Replace
- ❌ Automatic TPI observer (that still runs after teach/trade sessions)
- ❌ `tpi-summary.md` (that's still the reference document)
- ❌ TPI-aware risk validation in `/response-awareness-trade` (that still happens automatically)

### Adds Value By
- ✅ Making TPI scores **teachable** (not just numbers)
- ✅ Helping you **understand why** you have certain scores
- ✅ Exploring **strategic implications** through teaching scenarios
- ✅ Identifying **learning gaps** between philosophy and concept mastery
- ✅ Facilitating **conscious recalibration** at milestones

---

## Example Session: `/response-awareness-tpi velocity`

**User**: `/response-awareness-tpi velocity`

**System**:
```
# Understanding Your VELOCITY Score (85/100)

Your current velocity score is **85 (High Aggression)**.

This means you prioritize **capital growth** over preservation, accepting higher volatility for asymmetric upside potential.

## How This Score Was Derived

From 47 data points:
- Teaching sessions: You consistently chose aggressive position sizing (20-25%)
- Trade decisions: Your average position is 22% (vs conservative 10%)
- Concept learning: You prioritized "Kelly Criterion" over "DCA strategies"
- Confidence: 0.78 (high) - this is a stable, well-evidenced score

## Let's Test This Score (Mistake-First)

Scenario 1: You have a high-conviction thesis on ALT-X. You're 80% certain it will 5x in next 6 months.

Question: What % of your $2,500 portfolio would you allocate?

[Your answer will help verify if velocity=85 is accurate]
```

**User**: "I'd probably do 25%, maybe 30% if I'm really confident"

**System**:
```
✅ This aligns with velocity=85.

Someone with velocity=30 would answer "5-8%, not worth risking more."
Someone with velocity=95 would answer "50%+, go all-in on conviction."

Your answer (25-30%) confirms you're in the high-velocity range, but not reckless.

## Implications for Your Strategy

With velocity=85:
- ✅ Suited for: Concentrated conviction plays, cycle-timed deployment, accepting 30-50% drawdowns
- ❌ Unsuited for: Slow DCA strategies, risk-parity portfolios, market-neutral approaches

## Blind Spot: When Does Velocity=85 Backfire?

Scenario 2: You deployed 25% into ALT-X at $1.00. It drops to $0.60 (40% down).
Your thesis is still intact, but you're emotionally shaken.

What do you do?
A) Add another 25% (double down)
B) Hold position, do nothing
C) Cut to 15% (take some off)
```

**User**: "Probably B, hold. If thesis intact, no reason to sell, but also not sure about adding more when down."

**System**:
```
Interesting - this suggests your velocity might be more situational than your score indicates.

- Initial deployment: velocity=85 (aggressive 25% position)
- Drawdown response: velocity=60 (hold, but don't double down)

This is actually HEALTHY. Pure velocity=85 would say "thesis intact = add more."

Your profile shows: **Aggressive deployment, moderate drawdown management.**

This suggests you might benefit from:
1. Pre-setting "add points" before entry (e.g., "I'll add 10% more at -30%")
2. Learning "position scaling" concepts (build positions in tranches)
3. Separating "conviction" from "timing" (high conviction ≠ all at once)

Would you like me to teach position scaling strategies suited to your profile?
```

---

## WORLD_EVENTS_ANALYSIS Mode (NEW)

### Purpose
Analyze geopolitical/macro events through your TPI lens, generating probabilistic scenarios with historical precedents, then optionally logging to `world-events/event-impact-log.md`.

**Key Innovation**: Event analysis is **personalized** to your profile, portfolio, and thesis - not generic "war = bad" analysis.

### Workflow

**Step 1: Event Input Detection**

```python
if event_query provided:
    # User specified event: "US election 2024", "Middle East war"
    event_description = event_query
else:
    # No event specified - fetch recent major events
    Deploy geopolitical-risk-agent with auto-fetch mode
    event_description = search_recent_major_events()
```

**Step 2: Load User Context**

```
Read: portfolio/trading-philosophy-index.json (TPI scores, archetype)
Read: trades/active-positions.md (portfolio exposure, concentration)
Read: concepts/knowledge-graph.json (concept mastery, gaps)
Read: portfolio/goals-and-constraints.md (cycle thesis, timeline)
Read: world-events/event-impact-log.md (historical precedents)
```

**Step 3: Deploy Geopolitical-Risk-Agent**

```
Deploy geopolitical-risk-agent with inputs:
  - Event description (from user or auto-fetched)
  - User TPI profile
  - Portfolio state
  - Concept mastery
  - Active thesis (Q4 2025/Q1 2026 alt season)
  - Historical event log

Agent generates:
  1. Event classification (geopolitical, monetary, fiscal, etc.)
  2. TPI-specific impact analysis
  3. Probabilistic scenarios (Base, Positive, Negative, Black Swan)
  4. Historical precedent matching
  5. Recommended actions per scenario
  6. Concept learning recommendations
  7. Logging recommendation (YES/NO/WAIT)
```

**Step 4: Present Analysis to User**

```markdown
# Geopolitical Risk Analysis: [Event Name]

**Your Profile**: Cycle Sniper (timing=89, crowd=32, focus=79)
**Your Portfolio**: ETH 44%, crypto-native concentrated
**Your Thesis**: Q4 2025/Q1 2026 alt season

---

## Executive Summary

[3-5 sentence TPI-specific impact]

**Key Takeaway**: [One actionable insight for YOU specifically]

---

## TPI-Specific Impact

### On Your Philosophy
- **Timing (89)**: [How this affects YOUR cycle timing thesis]
- **Crowd (32)**: [Contrarian implications for YOU]
- **Focus (79)**: [Concentration vulnerability for YOUR portfolio]

### On Your Portfolio
- **ETH (44%)**: [Specific price action for YOUR largest position]
- **Correlation Risk**: [YOUR ETH + LINK exposure]

### On Your Concept Gaps
- **Macro-Liquidity** (functional): [Why THIS event reveals YOUR gap]

---

## Probabilistic Scenarios

### Base Case (65% probability)
**Timeline**: [Weeks/months]
**Transmission**: Event → Fed → Liquidity → Crypto → YOUR ETH position

**Impact on Your Thesis**:
- Cycle timing: Delayed / On track / Accelerated
- Q4 2025 target: Still viable / Needs adjustment

**Impact on Your Portfolio**:
- ETH: $3,950 → $X,XXX range
- Your P&L: +X% to -X%

**Actions for You**:
1. [Specific action based on YOUR profile]
2. [Monitoring for YOUR thesis]

**Historical Precedent**: [Similar event from event-impact-log.md]

---

### Positive Case (20% probability)
[Same structure, tailored to YOU]

---

### Negative Case (10% probability)
[Same structure, tailored to YOU]

---

### Black Swan (5% probability)
**Trigger**: [Catastrophic escalation]
**Impact**: YOUR portfolio -60%+ (ETH concentration = magnified loss)

**Actions**:
- Monitoring: [Leading indicators]
- Acceptance: [Tail risk, cannot fully hedge at $2.5k capital]

---

## Historical Precedents

### Russia-Ukraine War (Feb 2022)
**Similarities**: [What matches current event]
**Differences**: [What's different this time]
**Outcome**: BTC $45k → $17k (-62%), ETH -74%
**Lesson for YOU**: [Specific to YOUR contrarian bias and timing conviction]

---

## Recommended Actions

### Immediate (Next 7 days)
1. [Action based on Base Case probability]
2. [Action based on YOUR TPI profile]

### Conditional (If scenarios shift)
- If Positive Case probability increases → [Deploy more aggressively]
- If Negative Case → [Reduce exposure, delay deployment]

### Monitoring Plan
**Leading Indicators for YOUR thesis**:
- Fed policy signals (easing vs tightening)
- BTC dominance (>55% = risk-off, <45% = alt season)
- Oil prices (>$100 = Fed can't ease)

**Escalation Triggers for YOUR thesis**:
- If Fed signals NO cuts in 2025 → Abandon Q4 2025 timing
- If war escalates to NATO involvement → Exit all risk assets

---

## Concept Learning Recommendations

**Given this event, YOU should prioritize**:
1. **Macro-Liquidity** (HIGH urgency) - Event shows why liquidity cycles matter
2. **Geopolitical-Risk-Premium** (MEDIUM) - Understand how wars affect risk assets

---

## Logging Recommendation

**Should this be logged in `world-events/event-impact-log.md`?**

Criteria:
- [✓] Major market-moving event
- [✓] Affects YOUR thesis directly (cycle timing dependencies)
- [✓] Historical precedent value (future pattern matching)
- [✓] Educational value (teaches transmission mechanisms)

**Recommendation**: **YES**

```

**Step 5: Ask for Logging Confirmation**

```
This event meets criteria for logging to build YOUR precedent library.

Event template prepared:
---
### [Event Name] (Date)
**Event**: [What happened]
**Macro Response**: [Fed/fiscal/geopolitical]
**Liquidity**: [Tightening/expansion]
**Risk Sentiment**: [Risk-on/risk-off]
**Crypto Impact**: [Price, volume, narrative]
**Lessons**: [What to watch next time]
---

Log this event to `world-events/event-impact-log.md`?

Options:
1. YES - Log now (adds to your pattern matching library)
2. NO - Don't log (not significant enough)
3. WAIT - Reassess in [X days] (too early to judge impact)

Your choice: [1/2/3]
```

**Step 6: Execute User Choice**

```python
if user_choice == "YES":
    # Write event entry to world-events/event-impact-log.md
    append_event_to_log(event_template)
    confirm_message = "✅ Event logged to world-events/event-impact-log.md"

elif user_choice == "NO":
    confirm_message = "Event not logged. Continue monitoring if escalates."

elif user_choice == "WAIT":
    # Set reminder (manual for now, could be automated)
    confirm_message = f"Will reassess in {wait_period}. Monitor these indicators: {leading_indicators}"
```

### Web Search Integration

If no event specified, agent auto-fetches recent major events:

```python
# Search for recent major geopolitical/macro events
search_results = firecrawl_search(
    query=f"major world events geopolitical macro {current_month} {current_year}",
    limit=5,
    sources=["news"],
    scrapeOptions={
        "formats": ["markdown"],
        "onlyMainContent": true
    }
)

# Present top 3 events to user:
1. [Event 1 headline]
2. [Event 2 headline]
3. [Event 3 headline]

Which event should I analyze through your TPI lens? [1/2/3/other]
```

### Example Usage

**User triggers**:
```bash
# Auto-fetch recent events
/response-awareness-tpi events

# Analyze specific event (formal)
/response-awareness-tpi events "US election 2024 outcome"

# Or ask naturally (conversational)
/response-awareness-tpi what's happening with bitcoin today?
/response-awareness-tpi should I worry about the war?
/response-awareness-tpi how does the Fed policy affect my thesis?
```

**Agent workflow**:
1. Searches for event details (if not already known)
2. Loads YOUR context (TPI, portfolio, thesis, concepts)
3. Generates TPI-specific probabilistic scenarios
4. Matches historical precedents from YOUR event log
5. Recommends actions tailored to YOUR profile
6. Asks: "Should I log this for YOUR future reference?"
7. Executes YOUR choice (log / don't log / wait)

### Why This Is Powerful

**Traditional event analysis**: "Middle East war → oil up → inflation → bad for crypto"

**TPI-aware event analysis**:
```
Event: Middle East war escalation

Impact on YOU (Cycle Sniper, timing=89):
- YOUR thesis depends on Fed easing Q4 2024/Q1 2025
- Oil spike delays Fed easing = YOUR thesis at risk
- YOU have 14 months until Q4 2025 target
- GAP: YOU lack deep macro-liquidity mastery (functional, not internalized)

Impact on YOUR portfolio:
- YOUR ETH (44%) is risk asset, not safe haven
- YOUR concentration (focus=79) magnifies downside
- YOUR correlation (ETH + LINK) = no hedge

Impact on YOUR timeline:
- YOUR contrarian bias (crowd=32) may tempt early buy
- But war ≠ capitulation bottom (no liquidity support)
- RISK: YOU catching falling knife without Fed put

Actions for YOU:
1. DELAY deployment if war persists (thesis needs risk-on)
2. LEARN macro-liquidity to internalized (YOUR gap exposed)
3. MONITOR oil as leading indicator (>$100 = Fed can't ease)
4. REDUCE concentration if prolonged (add non-crypto hedge)

Precedent for YOU:
- Russia-Ukraine (Feb 2022): BTC -62%, ETH -74%
- YOUR contrarian instinct would have bought the dip
- But took 9 months to bottom (prolonged pain)
- Lesson: Geopolitical shocks ≠ quick capitulation
```

**This is personalized intelligence, not generic news commentary.**

---

## When to Use This Command

### Use Cases
1. **After first 15-20 data points**: "Let me understand what my TPI profile means"
2. **Before major trade decisions**: "Given my TPI, what strategies should I use?"
3. **After recalibration trigger**: "My portfolio doubled, should I adjust my philosophy?"
4. **When confused**: "My TPI says I'm aggressive, but I don't feel aggressive - why?"
5. **Learning strategy**: "What trader archetype am I? Who has succeeded with this profile?"

### Not Needed For
1. ❌ Automatic TPI updates (that's handled by observer)
2. ❌ Viewing current scores (just read `tpi-summary.md`)
3. ❌ Trade decisions (TPI already integrated in `/response-awareness-trade`)

---

## Kolbe 5392 Optimization

**Quick Start 9**:
- Starts with scenarios, not theory ("Here's what velocity=85 looks like in action...")
- Max 5 sentences per explanation
- Action-oriented ("Given your TPI, HERE'S what to do...")

**Fact Finder 5**:
- Depth on demand (user can ask "why?" to go deeper)
- Evidence shown when relevant ("This score came from these 12 decisions...")

**Follow Through 3**:
- No rigid structured lessons
- Conversational flow, jump between topics as needed

**Implementor 2**:
- Concrete examples, real scenarios
- Historical trader archetypes as reference points

---

## Deliverable

**New file created**: `.claude/commands/response-awareness-tpi.md`

**Integration points**:
- Reads: `portfolio/trading-philosophy-index.json`, `tpi-summary.md`, `tpi-extraction-log.md`
- Writes: Nothing (read-only teaching session)
- Updates: Can trigger manual TPI recalibration if user explicitly decides scores should change

**Not redundant because**:
- Observer = **passive extraction** (builds TPI automatically)
- This command = **active teaching** (helps you understand and use TPI)

---

## Architecture Decision

### Option A: Dedicated `/response-awareness-tpi` command
**Pros**:
- Clear entry point for TPI learning
- Can have TPI-specific teaching logic
- User knows "I want to learn about my TPI" → one command

**Cons**:
- Adds another command to learn
- Might be underused (only needed occasionally)

### Option B: Integrate into `/response-awareness-teach`
**Pros**:
- Reuses existing teaching infrastructure
- TPI becomes a "concept" you can learn like any other
- Single teaching command for all learning

**Cons**:
- TPI is special (it's about YOU, not a market concept)
- Mixing TPI introspection with concept learning might be confusing

### Recommendation: **Option A** (Dedicated Command)

**Reasoning**:
- TPI introspection is fundamentally different from learning "BTC cycles"
- You'll want to revisit TPI periodically (portfolio milestones, confusion moments)
- Having explicit command makes it **discoverable** ("Oh, I can learn about my TPI with `/response-awareness-tpi`")
- Can evolve independently (add archetype libraries, strategy templates, etc.)

---

## Summary

**Is `/response-awareness-tpi` necessary?**

**Short answer**: Not strictly necessary (TPI works without it), but **highly valuable** for:
1. Understanding what your scores mean (through teaching scenarios)
2. Exploring strategic implications (suited/unsuited strategies)
3. Identifying learning gaps (TPI philosophy vs concept mastery)
4. Conscious recalibration (portfolio milestones, cycle shifts)
5. Archetype comparison (pattern matching to historical traders)

**Was it already covered?**

Partially:
- ✅ TPI extraction and updates (covered by observer)
- ✅ Human-readable summary (covered by `tpi-summary.md`)
- ✅ Risk validation integration (covered by `/response-awareness-trade`)
- ❌ **Interactive teaching about TPI** (NOT covered - this fills the gap)
- ❌ **Strategic implications exploration** (NOT covered)
- ❌ **Archetype comparison** (NOT covered)

**Recommendation**: **Implement it**. The command transforms TPI from "passive behavioral tracking" into "active strategic self-knowledge."
