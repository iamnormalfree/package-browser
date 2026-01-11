# Teaching Queue JSON Schema

## Purpose
Define the structure of teaching queue files created by multi-session teaching.

## File Location
`concepts/teaching-queues/{source-document-name}.json`

**Examples**:
- `eth-oct25-pullback.json` (from `financial-readings/eth-oct25-pullback.md`)
- `bond-markets-primer.json` (from `concepts/active/bond-markets-primer.md`)

---

## Complete Schema

```json
{
  "source_document": "financial-readings/eth-oct25-pullback.md",
  "extracted_date": "2025-10-08T15:30:00Z",
  "last_updated": "2025-10-08T16:45:00Z",
  "total_concepts": 9,
  "completed": 2,
  "outstanding": 7,
  "progress_pct": 22.2,

  "sessions": [
    {
      "session_id": "teach_001",
      "concept_id": "support-resistance-levels",
      "concept_name": "Support and Resistance Levels",
      "category": "technical_analysis",
      "description": "Price levels where buying/selling pressure concentrates, creating barriers to price movement",
      "priority": 95,
      "prerequisites": [],
      "status": "completed",
      "estimated_duration_min": 15,
      "actual_duration_min": 18,
      "completed_date": "2025-10-08T15:55:00Z",
      "mastery_achieved": "functional",
      "session_log": "sessions/recent/2025-10-08_support-resistance-levels.md",
      "related_concepts": ["overbought-indicators-rsi", "profit-taking-mechanics", "liquidation-cascades"]
    },
    {
      "session_id": "teach_002",
      "concept_id": "overbought-indicators-rsi",
      "concept_name": "Overbought Indicators (RSI)",
      "category": "technical_analysis",
      "description": "Relative Strength Index measuring momentum to identify overextended price moves",
      "priority": 90,
      "prerequisites": ["support-resistance-levels"],
      "status": "ready",
      "estimated_duration_min": 20,
      "actual_duration_min": null,
      "completed_date": null,
      "mastery_achieved": null,
      "session_log": null,
      "related_concepts": ["profit-taking-mechanics", "support-resistance-levels"]
    },
    {
      "session_id": "teach_003",
      "concept_id": "liquidation-cascades",
      "concept_name": "Liquidation Cascades",
      "category": "risk_management",
      "description": "Chain reaction where forced liquidations trigger more liquidations, amplifying price moves",
      "priority": 85,
      "prerequisites": ["support-resistance-levels", "leverage-crypto-trading"],
      "status": "blocked",
      "estimated_duration_min": 25,
      "actual_duration_min": null,
      "completed_date": null,
      "mastery_achieved": null,
      "session_log": null,
      "related_concepts": ["leverage-crypto-trading", "support-resistance-levels"]
    },
    {
      "session_id": "teach_004",
      "concept_id": "usd-strength-crypto-impact",
      "concept_name": "USD Strength Impact on Crypto (DXY Correlation)",
      "category": "macro_economics",
      "description": "How US Dollar strength affects crypto prices through risk-on/risk-off dynamics",
      "priority": 80,
      "prerequisites": ["risk-on-risk-off-dynamics"],
      "status": "blocked",
      "estimated_duration_min": 20,
      "actual_duration_min": null,
      "completed_date": null,
      "mastery_achieved": null,
      "session_log": null,
      "related_concepts": ["risk-on-risk-off-dynamics", "treasury-yields"]
    },
    {
      "session_id": "teach_005",
      "concept_id": "profit-taking-mechanics",
      "concept_name": "Profit-Taking Mechanics",
      "category": "market_psychology",
      "description": "Why traders sell near resistance after rallies and how this creates pullbacks",
      "priority": 75,
      "prerequisites": ["support-resistance-levels"],
      "status": "ready",
      "estimated_duration_min": 15,
      "actual_duration_min": null,
      "completed_date": null,
      "mastery_achieved": null,
      "session_log": null,
      "related_concepts": ["overbought-indicators-rsi", "support-resistance-levels"]
    },
    {
      "session_id": "teach_006",
      "concept_id": "etf-inflows-price-impact",
      "concept_name": "ETF Inflows and Price Impact",
      "category": "fundamental_analysis",
      "description": "How institutional money flowing into ETFs drives spot market prices",
      "priority": 70,
      "prerequisites": [],
      "status": "ready",
      "estimated_duration_min": 20,
      "actual_duration_min": null,
      "completed_date": null,
      "mastery_achieved": null,
      "session_log": null,
      "related_concepts": ["institutional-demand"]
    },
    {
      "session_id": "teach_007",
      "concept_id": "leverage-crypto-trading",
      "concept_name": "Leverage in Crypto Trading",
      "category": "risk_management",
      "description": "How borrowed capital amplifies both gains and losses in crypto positions",
      "priority": 65,
      "prerequisites": [],
      "status": "ready",
      "estimated_duration_min": 25,
      "actual_duration_min": null,
      "completed_date": null,
      "mastery_achieved": null,
      "session_log": null,
      "related_concepts": ["liquidation-cascades", "position-sizing"]
    },
    {
      "session_id": "teach_008",
      "concept_id": "risk-on-risk-off-dynamics",
      "concept_name": "Risk-On/Risk-Off Market Dynamics",
      "category": "macro_economics",
      "description": "How market sentiment shifts between risky assets (crypto) and safe havens (bonds/USD)",
      "priority": 60,
      "prerequisites": [],
      "status": "ready",
      "estimated_duration_min": 20,
      "actual_duration_min": null,
      "completed_date": null,
      "mastery_achieved": null,
      "session_log": null,
      "related_concepts": ["usd-strength-crypto-impact", "treasury-yields"]
    },
    {
      "session_id": "teach_009",
      "concept_id": "asset-correlation-eth-ai",
      "concept_name": "Asset Correlation (ETH/AI Stocks)",
      "category": "market_psychology",
      "description": "How crypto and tech stocks move together during risk-on/off cycles",
      "priority": 50,
      "prerequisites": ["risk-on-risk-off-dynamics"],
      "status": "blocked",
      "estimated_duration_min": 20,
      "actual_duration_min": null,
      "completed_date": null,
      "mastery_achieved": null,
      "session_log": null,
      "related_concepts": ["risk-on-risk-off-dynamics"]
    }
  ],

  "teaching_path": {
    "recommended_sequence": [
      "support-resistance-levels",
      "etf-inflows-price-impact",
      "leverage-crypto-trading",
      "risk-on-risk-off-dynamics",
      "overbought-indicators-rsi",
      "profit-taking-mechanics",
      "usd-strength-crypto-impact",
      "liquidation-cascades",
      "asset-correlation-eth-ai"
    ],
    "rationale": "Foundational concepts (support/resistance) first, then independent topics (ETF inflows, leverage), then build to complex interactions (liquidations, correlations)"
  },

  "categories": {
    "technical_analysis": {
      "count": 2,
      "concepts": ["support-resistance-levels", "overbought-indicators-rsi"],
      "completed": 1,
      "outstanding": 1
    },
    "macro_economics": {
      "count": 2,
      "concepts": ["usd-strength-crypto-impact", "risk-on-risk-off-dynamics"],
      "completed": 0,
      "outstanding": 2
    },
    "market_psychology": {
      "count": 2,
      "concepts": ["profit-taking-mechanics", "asset-correlation-eth-ai"],
      "completed": 0,
      "outstanding": 2
    },
    "fundamental_analysis": {
      "count": 1,
      "concepts": ["etf-inflows-price-impact"],
      "completed": 0,
      "outstanding": 1
    },
    "risk_management": {
      "count": 2,
      "concepts": ["liquidation-cascades", "leverage-crypto-trading"],
      "completed": 0,
      "outstanding": 2
    }
  },

  "metadata": {
    "created_by": "document-concept-extractor",
    "document_word_count": 1250,
    "extraction_method": "llm_analysis",
    "extraction_model": "claude-sonnet-4-20250115",
    "queue_version": "1.0"
  }
}
```

---

## Field Definitions

### Top-Level Fields

| Field | Type | Description |
|-------|------|-------------|
| `source_document` | string | Relative path to source document |
| `extracted_date` | ISO 8601 | When queue was first created |
| `last_updated` | ISO 8601 | Last modification timestamp |
| `total_concepts` | integer | Total concepts in queue |
| `completed` | integer | Number of completed sessions |
| `outstanding` | integer | Number of not-yet-completed sessions |
| `progress_pct` | float | Completion percentage (completed/total * 100) |

### Session Object Fields

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| `session_id` | string | Yes | Unique identifier (teach_001, teach_002, ...) |
| `concept_id` | string | Yes | Kebab-case concept identifier |
| `concept_name` | string | Yes | Human-readable concept name |
| `category` | string | Yes | Domain category (see Categories section) |
| `description` | string | Yes | 1-sentence explanation of concept |
| `priority` | integer | Yes | Priority score (0-100, higher = more important) |
| `prerequisites` | array | Yes | List of `concept_id` values that must be learned first |
| `status` | enum | Yes | `ready`, `blocked`, or `completed` |
| `estimated_duration_min` | integer | Yes | Expected teaching duration in minutes |
| `actual_duration_min` | integer | No | Actual time taken (null until completed) |
| `completed_date` | ISO 8601 | No | When session was completed (null if not done) |
| `mastery_achieved` | enum | No | `surface`, `functional`, `deep`, or null |
| `session_log` | string | No | Path to session log file (null until completed) |
| `related_concepts` | array | Yes | Related `concept_id` values for synergy detection |

### Status Values

| Status | Meaning |
|--------|---------|
| `ready` | Can be learned now (all prerequisites satisfied) |
| `blocked` | Cannot learn yet (missing prerequisites) |
| `completed` | Already learned in this queue |

### Categories

**Market-Focused Categories**:

| Category | Description | Example Concepts |
|----------|-------------|------------------|
| `technical_analysis` | Chart patterns, indicators, price action | RSI, support/resistance, moving averages |
| `macro_economics` | Fed policy, currency dynamics, global liquidity | DXY correlation, treasury yields, rate cuts |
| `market_psychology` | Sentiment, crowd behavior, emotional trading | FOMO, profit-taking, fear/greed cycles |
| `fundamental_analysis` | On-chain metrics, valuation, adoption | ETF flows, exchange reserves, network activity |
| `risk_management` | Position sizing, leverage, liquidations | Stop losses, leverage ratios, drawdown limits |

**Technical-Focused Categories** (protocols, architecture):

| Category | Description | Example Concepts |
|----------|-------------|------------------|
| `blockchain_fundamentals` | Consensus mechanisms, mining, blockchain mechanics | Proof-of-Work, UTXO model, longest chain rule, merkle trees |
| `smart_contract_engineering` | EVM, Solidity, contract design, security | Gas mechanics, reentrancy, storage slots, opcodes |
| `protocol_design` | Tokenomics, governance, validator mechanics | Staking rewards, slashing, voting mechanisms, incentive design |
| `cryptography` | Hash functions, signatures, zero-knowledge proofs | SHA-256, ECDSA, merkle proofs, zk-SNARKs |
| `layer2_scaling` | Rollups, state channels, scaling solutions | Optimistic rollups, zk-rollups, fraud proofs, data availability |

**Psychology/Philosophy-Focused Categories** (mindset, wisdom):

| Category | Description | Example Concepts |
|----------|-------------|------------------|
| `trading_psychology` | Discipline, emotional control, trader mindset | Patience in positions, cutting losses, detachment, tape reading |
| `investment_philosophy` | Long-term value investing principles | Margin of safety, Mr. Market, circle of competence, intrinsic value |
| `behavioral_finance` | Cognitive biases and decision-making errors | Loss aversion, anchoring, confirmation bias, survivorship bias |
| `wealth_mindset` | Long-term wealth building and financial independence | Compounding, time horizons, delayed gratification, financial freedom |

---

## Status Transitions

```
Initial State:
  IF prerequisites.length == 0 OR all(prereq in completed):
    status = "ready"
  ELSE:
    status = "blocked"

After Teaching Session:
  status = "completed"
  completed_date = now()
  actual_duration_min = session_duration
  mastery_achieved = "functional" | "surface" | "deep"

Unblocking Check (run after each completion):
  FOR EACH session WHERE status == "blocked":
    IF all(prereq in completed_sessions):
      session.status = "ready"
```

---

## Priority Scoring Algorithm

```python
def calculate_priority(concept, knowledge_graph, portfolio):
    """
    Score: 0-100 (higher = more important)
    """
    score = 50  # Base score

    # +20 if no prerequisites (can learn immediately)
    if len(concept.prerequisites) == 0:
        score += 20

    # +15 if highly relevant to user's portfolio
    if concept.is_relevant_to_portfolio(portfolio):
        score += 15

    # +10 if mentioned early in document (likely foundational)
    if concept.first_mention_position < 0.3:  # First 30% of document
        score += 10

    # +5 if enables many other concepts
    enabled_count = count_concepts_enabled_by(concept)
    score += min(enabled_count * 5, 15)

    # -10 if already partially learned (in knowledge graph as "surface")
    if knowledge_graph.has_concept(concept.id):
        if knowledge_graph.mastery_level(concept.id) == "surface":
            score -= 10

    # -20 for high complexity (teach simpler concepts first)
    if concept.estimated_duration_min > 25:
        score -= 20

    return max(0, min(100, score))  # Clamp to 0-100
```

---

## Example Queries

### Get Ready Concepts
```python
ready = [s for s in queue["sessions"] if s["status"] == "ready"]
ready_sorted = sorted(ready, key=lambda x: x["priority"], reverse=True)
```

### Get Concepts by Category
```python
tech_analysis = [s for s in queue["sessions"]
                 if s["category"] == "technical_analysis"]
```

### Get Next Recommended
```python
next_concept = max(
    [s for s in queue["sessions"] if s["status"] == "ready"],
    key=lambda x: x["priority"]
)
```

### Calculate Progress
```python
progress = (queue["completed"] / queue["total_concepts"]) * 100
```

### Find Blocking Prerequisites
```python
for session in queue["sessions"]:
    if session["status"] == "blocked":
        missing = [p for p in session["prerequisites"]
                   if not is_completed(p)]
        print(f"{session['concept_name']} needs: {missing}")
```

---

## Validation Rules

**Queue file must**:
- ✅ Be valid JSON
- ✅ Have at least 2 sessions (else use single-session mode)
- ✅ Have unique `session_id` values
- ✅ Have unique `concept_id` values
- ✅ All `prerequisites` must reference existing `concept_id` values
- ✅ `progress_pct` must equal `(completed / total_concepts) * 100`
- ✅ `outstanding` must equal `total_concepts - completed`
- ✅ All category counts must sum to `total_concepts`

**Status consistency**:
- ✅ If `status == "completed"`, must have `completed_date`, `actual_duration_min`, `mastery_achieved`
- ✅ If `status == "blocked"`, at least one prerequisite not yet completed
- ✅ If `status == "ready"`, all prerequisites must be completed (or no prerequisites)

---

## File Management

### Create Queue
```bash
# Triggered by: /response-awareness-teach financial-readings/eth-oct25-pullback.md
# Creates: concepts/teaching-queues/eth-oct25-pullback.json
```

### Update Queue
```bash
# After each teaching session completes
# Updates: completion status, progress, newly ready concepts
```

### Resume Queue
```bash
# User re-runs: /response-awareness-teach financial-readings/eth-oct25-pullback.md
# System detects existing queue and asks to resume
```

### Delete Queue
```bash
# Manual cleanup or user chooses "start fresh"
rm concepts/teaching-queues/eth-oct25-pullback.json
```

---

## Integration with Knowledge Graph

After each session, sync to `concepts/knowledge-graph.json`:

```json
{
  "concepts": [
    {
      "id": "support-resistance-levels",
      "mastery": "functional",
      "source": "teaching_queue_eth_oct25_pullback",
      "learned_date": "2025-10-08",
      "teaching_queue": "eth-oct25-pullback.json",
      "session_id": "teach_001",
      "next_verification": "2025-11-08"
    }
  ]
}
```

This allows knowledge graph to:
- Track which concepts came from which teaching queue
- Schedule T+30/60/90 verification
- Prevent duplicate teaching if concept already mastered
