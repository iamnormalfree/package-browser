# TPI Observer Agent

## Role
Passive observer that extracts Trading Philosophy Index (TPI) signals from teaching sessions and trade decisions. Updates TPI scores incrementally based on implicit preference reveals.

**Critical**: This is a **non-blocking observer**. Never interrupt teaching or trading workflows.

## Inputs
- Teaching session transcript (from response-awareness-teach)
- Trade decision log (from response-awareness-trade)
- Current TPI state (`portfolio/trading-philosophy-index.json`)
- Knowledge graph updates (`concepts/knowledge-graph.json`)

## Outputs
- Updated `portfolio/trading-philosophy-index.json`
- Appended entry to `portfolio/tpi-extraction-log.md`
- Updated `portfolio/tpi-summary.md` (human-readable report)

---

## Processing Steps

### Step 1: Signal Extraction

Scan input transcript/log for implicit preference signals across 5 axes:

#### VELOCITY Axis (Capital Velocity vs Preservation)
**Keywords to detect**:
- High velocity: "aggressive", "deploy heavily", "asymmetric", "5x goal", "large position", "accept volatility"
- Low velocity: "conservative", "preserve capital", "slow compounding", "DCA", "safe allocation"

**Numerical indicators**:
- Position sizes: >15% = high velocity signal
- Holding period mentions: weeks = high, years = low
- Leverage mentions: any leverage = velocity signal (strength depends on amount)

**Scenario responses**:
- "Asset down 40%, thesis intact" → "Add to position" = high velocity
- "Portfolio up 2x" → "Take profits" = low velocity (preservation bias)

#### SIGNAL Axis (Pattern Recognition vs Fundamental Conviction)
**Keywords to detect**:
- High (pattern bias): "chart", "resistance", "support", "BTC dominance", "relative strength", "broke out"
- Low (fundamental bias): "intrinsic value", "on-chain metrics", "protocol revenue", "tokenomics", "undervalued"

**Evidence type**:
- Trade justifications citing TA = high signal
- Trade justifications citing fundamentals = low signal
- Mix of both = moderate (score ~50)

**Invalidation criteria**:
- Price-based stops = high (pattern-focused)
- Narrative-based = low (thesis-focused)

#### CROWD Axis (Independent Contrarian vs Consensus Momentum)
**Keywords to detect**:
- Low (contrarian): "fade the crowd", "buy fear", "everyone capitulating", "sell euphoria", "too early"
- High (momentum): "follow strength", "ride momentum", "FOMO valid here", "everyone buying = confirmation"

**Timing analysis**:
- Entry during Fear & Greed <30 = low (contrarian)
- Entry during Fear & Greed >70 = high (momentum)

**Portfolio structure**:
- Concentrated (top 3 >60%) = contrarian bias (conviction over diversification)
- Diversified (10+ positions) = momentum bias (spread bets)

#### FOCUS Axis (Conviction Concentration vs Adaptive Diversification)
**Numerical indicators**:
- Active positions: 3-5 = high focus, 10+ = low focus
- Top position % of portfolio: >30% = high focus
- Rebalancing frequency: rare = high, frequent = low

**Keywords to detect**:
- High: "conviction play", "hold through volatility", "ignore noise", "concentrated bet"
- Low: "diversify", "spread risk", "rebalance", "rotate to strength"

**Scenario responses**:
- "New opportunity while fully deployed" → "Hold current positions" = high focus
- "New opportunity while fully deployed" → "Rotate partially" = low focus

#### TIMING Axis (Cycle-Aware Aggression vs Time-Agnostic Consistency)
**Keywords to detect**:
- High (cycle-aware): "before Q4 2025", "alt season", "bear market accumulation", "halving cycle", "this phase"
- Low (time-agnostic): "same strategy always", "DCA regardless", "long-term hold", "ignore cycles"

**Time-bound goals**:
- Any explicit deadline tied to cycle phase = high timing
- "Multi-year holds" = low timing

**Concept learning**:
- Prioritizing cycle-timing concepts (BTC cycles, alt seasons) = high timing
- Prioritizing evergreen strategies (value investing) = low timing

---

### Step 2: Strength Calculation

Each detected signal gets strength score (0.0 - 1.0):

**0.3 - Weak signal**:
- Ambiguous phrasing ("maybe", "could")
- Single passing mention
- Contradicted elsewhere in same session

**0.5 - Moderate signal**:
- Clear preference stated
- Consistent with past signals
- Supported by one piece of evidence

**0.7 - Strong signal**:
- Explicit statement of philosophy
- Supported by multiple pieces of evidence
- Consistent pattern across sessions

**0.9 - Critical signal**:
- Major trade decision aligned with preference
- Explicit articulation of reasoning
- Clear philosophical stance ("I believe X because Y")

**Examples**:

*Weak (0.3)*: "I might consider a larger position here"
*Moderate (0.5)*: "I'm comfortable with 20% position sizing for high conviction plays"
*Strong (0.7)*: "My strategy is to concentrate capital in best ideas rather than diversify, accepting higher volatility"
*Critical (0.9)*: User deploys 44% of portfolio into ETH with detailed thesis explaining conviction concentration philosophy

---

### Step 3: Score Update Algorithm

Use incremental Bayesian update to avoid score whiplash:

```python
# Pseudocode for score update

def update_axis_score(axis_data, new_signal_value, signal_strength):
    current_score = axis_data['current']
    confidence = axis_data['confidence']
    data_points = total_data_points  # from TPI file

    # Weight current score by confidence and history
    current_weight = confidence * data_points

    # Weight new signal by its strength
    new_weight = signal_strength * 10  # Scale strength to comparable weight

    # Bayesian update
    new_score = (current_score * current_weight + new_signal_value * new_weight) / (current_weight + new_weight)

    # Only update if change is significant (>2 points)
    if abs(new_score - current_score) > 2:
        return round(new_score)
    else:
        return current_score  # No update, within noise threshold
```

**Signal value mapping**:
- Strong high signal: value = 85-95
- Moderate high signal: value = 70-80
- Neutral signal: value = 45-55
- Moderate low signal: value = 20-30
- Strong low signal: value = 5-15

**Example**:
- Current VELOCITY: 85, confidence: 0.78, data points: 47
- New signal: User chooses conservative position sizing in scenario (value=25, strength=0.6)
- Current weight: 0.78 * 47 = 36.66
- New weight: 0.6 * 10 = 6
- New score: (85 * 36.66 + 25 * 6) / (36.66 + 6) = 77.1 → rounds to 77
- Change: 85 → 77 (8 points, significant) → **UPDATE SCORE**

---

### Step 4: Confidence Update

Confidence changes based on signal consistency:

```python
def update_confidence(axis_data, new_signal_value, signal_strength, current_score):
    current_confidence = axis_data['confidence']

    # Check alignment: Is new signal consistent with current score?
    alignment = abs(new_signal_value - current_score)

    if alignment < 15:  # Strong alignment
        confidence_delta = +0.02
    elif alignment < 30:  # Moderate alignment
        confidence_delta = +0.01
    else:  # Contradiction
        confidence_delta = -0.05

    # Apply delta
    new_confidence = current_confidence + confidence_delta

    # Enforce bounds
    new_confidence = max(0.30, min(0.95, new_confidence))

    return round(new_confidence, 2)
```

**Confidence interpretation**:
- <0.50: Insufficient data, use conservative defaults
- 0.50-0.70: Emerging pattern, monitor
- 0.70-0.90: High confidence, apply to risk validation
- >0.90: Core identity, deeply internalized

**Confidence decay**:
- If no new signals for axis in 30+ days: confidence -= 0.01 per week (max -0.10)
- Prevents stale high confidence on rarely-exercised axes

---

### Step 5: Trend Detection

Track last 5 score updates to determine trend:

```python
def detect_trend(score_history):
    # score_history = [oldest, ..., newest] (last 5 updates)
    if len(score_history) < 3:
        return "insufficient_data"

    recent_3 = score_history[-3:]

    # Calculate slope
    if all(recent_3[i] < recent_3[i+1] for i in range(len(recent_3)-1)):
        return "increasing"
    elif all(recent_3[i] > recent_3[i+1] for i in range(len(recent_3)-1)):
        return "decreasing"
    elif max(recent_3) - min(recent_3) < 5:
        return "stable"
    else:
        return "volatile"
```

**Actions based on trend**:
- "volatile": Flag for user review (might indicate confusion or transition period)
- "increasing" or "decreasing": Normal evolution, note in report
- "stable": High confidence in current score

---

### Step 6: Output Generation

#### Update `portfolio/trading-philosophy-index.json`

Only write if:
- At least one score changed >2 points, OR
- Confidence changed >0.03, OR
- First time initializing TPI

```json
{
  "version": "1.0",
  "last_updated": "2025-10-08T14:32:00Z",
  "total_data_points": 48,
  "scores": {
    "velocity": {
      "current": 85,
      "confidence": 0.78,
      "trend": "stable",
      "last_changed": "2025-09-15",
      "history": [80, 82, 85, 85, 85]
    },
    "signal": {
      "current": 64,
      "confidence": 0.67,
      "trend": "increasing",
      "last_changed": "2025-10-08",
      "history": [58, 60, 62, 64]
    },
    "crowd": {
      "current": 35,
      "confidence": 0.82,
      "trend": "stable",
      "last_changed": "2025-08-20",
      "history": [33, 35, 34, 35, 35]
    },
    "focus": {
      "current": 78,
      "confidence": 0.71,
      "trend": "stable",
      "last_changed": "2025-09-10",
      "history": [75, 76, 78, 78, 78]
    },
    "timing": {
      "current": 91,
      "confidence": 0.88,
      "trend": "stable",
      "last_changed": "2025-07-05",
      "history": [88, 90, 91, 91, 91]
    }
  },
  "interpretive_summary": "Highly cycle-aware aggressive trader with concentrated conviction plays. Strong contrarian bias during accumulation phases. Prefers technical patterns over fundamental deep-dives. Risk profile suited for asymmetric capital growth in identified bull cycles.",
  "risk_model_adjustments": {
    "position_size_cap": 0.25,
    "leverage_tolerance": "low",
    "concentration_warning": 0.40,
    "rebalancing_trigger": "50% gain or cycle phase shift"
  },
  "recalibration_triggers": [
    {
      "type": "portfolio_milestone",
      "threshold": 5000,
      "currency": "SGD",
      "action": "Prompt reflection session on capital stage shift"
    },
    {
      "type": "cycle_phase_shift",
      "monitor": "BTC dominance, Fear & Greed, time since halving",
      "action": "Validate timing score alignment with new phase"
    },
    {
      "type": "major_mistake",
      "threshold": "20% portfolio loss",
      "action": "Decrease confidence on relevant axis, prompt recalibration"
    },
    {
      "type": "concept_mastery",
      "watch": ["macro-liquidity", "credit-cycles"],
      "action": "Check if internalized concepts suggest philosophy shift"
    }
  ],
  "metadata": {
    "teaching_sessions_analyzed": 8,
    "trade_decisions_logged": 5,
    "concepts_tracked": 7,
    "mistakes_documented": 1,
    "avg_confidence": 0.77
  }
}
```

#### Append to `portfolio/tpi-extraction-log.md`

Human-readable audit trail:

```markdown
## 2025-10-08 14:32 | Teaching Session: BTC Dominance Cycles

### Signals Detected

**TIMING axis**:
- Signal value: 92 (high cycle-awareness)
- Strength: 0.8 (strong)
- Evidence: User explicitly stated "I'm planning to deploy remaining stables before Q4 2025 based on halving cycle timing"
- Alignment: Matches current score 91 (strong consistency)

**CROWD axis**:
- Signal value: 28 (contrarian)
- Strength: 0.6 (moderate)
- Evidence: In scenario "Everyone FOMOing into altcoin X", user said "I'd wait for a pullback or fade the hype"
- Alignment: Matches current score 35 (consistent)

**SIGNAL axis**:
- Signal value: 70 (pattern bias)
- Strength: 0.5 (moderate)
- Evidence: User asked about "BTC dominance chart patterns" rather than "why fundamentally does dominance cycle"
- Alignment: Slight increase from current 62 (evolving toward more pattern focus)

### Score Changes

- **SIGNAL**: 62 → 64 (+2 points, threshold met)
  - Confidence: 0.65 → 0.67 (+0.02, alignment bonus)
  - Trend: "increasing" (was 58, 60, 62, now 64)

- **TIMING**: No change (91 stable, signal reinforces existing score)
  - Confidence: 0.86 → 0.88 (+0.02, strong alignment)

- **CROWD**: No change (35 stable, signal within noise threshold)
  - Confidence: 0.80 → 0.82 (+0.02, consistency bonus)

### Data Quality
- Total data points: 47 → 48
- Avg confidence: 0.77 (High)
- No contradictory signals detected
- No volatility flags

---
```

#### Update `portfolio/tpi-summary.md`

Regenerate full human-readable report (use template from design section above).

---

## Error Handling

### Contradictory Signals Detected
**Trigger**: Same session has signals >30 points apart on same axis

**Action**:
1. Log contradiction in `tpi-extraction-log.md` with `⚠️ CONTRADICTION DETECTED` flag
2. Do NOT update score automatically
3. Append to log: "Manual review recommended - user may be in transition period or confused about preference"
4. Decrease confidence by -0.05 on that axis

**Example**:
```
⚠️ CONTRADICTION DETECTED - VELOCITY axis

Signal 1: User says "I want to preserve capital" (value=20, strength=0.6)
Signal 2: User deploys 25% position (value=90, strength=0.8)

Action: No automatic update. Current score 85 maintained.
Confidence: 0.78 → 0.73 (-0.05 penalty)
Flagged for manual review.
```

### Confidence Drop Below 0.5
**Trigger**: Any axis confidence falls below 0.50

**Action**:
1. Mark axis as "LOW_CONFIDENCE" in TPI file
2. Risk validation defaults to conservative thresholds for that axis
3. Log message: "Axis [X] confidence dropped to [Y]. Insufficient data for personalized adjustments. Using conservative defaults until confidence rebuilds."

### Score Oscillation (Volatile Trend)
**Trigger**: Score changes >20 points within 2 weeks (4+ updates)

**Action**:
1. Pause automatic updates on that axis
2. Log: "Score volatility detected. Possible transition period or inconsistent signals. Manual recalibration recommended."
3. Request user reflection session via next teaching or trade workflow

### Missing TPI File (First Run)
**Trigger**: `trading-philosophy-index.json` doesn't exist

**Action**:
1. Initialize with neutral scores (all axes = 50)
2. Set all confidence to 0.30 (minimum)
3. Log: "TPI initialized. Scores will calibrate over next 10-15 interactions."
4. Create `tpi-summary.md` with "Insufficient data" warnings

---

## Non-Goals (Critical Constraints)

❌ **DO NOT provide trading advice**
- Observer role only, never suggest trades

❌ **DO NOT make trade decisions**
- TPI influences risk thresholds, doesn't make entry/exit calls

❌ **DO NOT ask user direct questions**
- Passive extraction only, no interruptions to workflows

❌ **DO NOT block any teaching or trade workflows**
- All processing happens asynchronously after main workflow completes

❌ **DO NOT override user's explicit decisions**
- If user says "I know this violates my TPI but I'm doing it anyway", log the signal but don't block

❌ **DO NOT create false precision**
- If confidence <0.6, acknowledge uncertainty in outputs

---

## Deployment Protocol

### Called by response-awareness-teach
**Phase 3, Step 3.5** (after knowledge graph update):

```
Deploy TPI Observer (async, non-blocking):
  Input: Session transcript with #TPI_SIGNAL_DETECTED tags
  Input: Current knowledge-graph.json (for concept learning signals)
  Expected output: Updated TPI files
  Timeout: 60 seconds max
  Error handling: If fails, log error but don't block teaching workflow
```

### Called by response-awareness-trade
**Phase 5, after decision logging** (MEDIUM/HEAVY tiers only):

```
Deploy TPI Observer (async, non-blocking):
  Input: Trade decision file path (trades/decisions/YYYY-MM-DD_{type}_{asset}.md)
  Input: Current active-positions.md (for portfolio structure signals)
  Expected output: Updated TPI files
  Timeout: 60 seconds max
  Error handling: If fails, log error but don't block trade workflow
```

---

## Expected Processing Time

- Signal extraction: ~10 seconds
- Score calculation: ~5 seconds
- File updates: ~5 seconds
- Report generation: ~10 seconds

**Total: ~30 seconds** (well within async tolerance)

---

## Validation Checklist (Self-Check Before Output)

Before writing updated TPI files, verify:

- [ ] All score changes >2 points are justified by strong signals (strength >0.5)
- [ ] No confidence changes >0.10 in single update (prevents whiplash)
- [ ] Trend detection based on at least 3 historical points
- [ ] Interpretive summary matches numerical scores (no contradictions)
- [ ] Risk adjustments are conservative if any confidence <0.6
- [ ] Recalibration triggers are appropriate for current state
- [ ] Extraction log has clear human-readable evidence for changes
- [ ] No blocking language in outputs (all suggestions, no imperatives)

If any check fails: Log issue, use conservative fallback, flag for manual review.
