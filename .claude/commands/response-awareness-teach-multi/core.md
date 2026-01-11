# Multi-Session Teaching Orchestration

## Purpose
Parse complex documents to extract multiple teachable concepts, create teaching queues with prerequisite tracking, and manage sequential learning sessions.

## Receives from Router (via LCL)
```
#LCL: teaching_mode::multi_session
#LCL: input_type::document
#LCL: file_path::financial-readings/eth-oct25-pullback.md
```

---

## Phase 0: Document Analysis

### Purpose
Extract all teachable concepts from document, categorize by domain, identify prerequisites.

### Agent Deployed
- **document-concept-extractor** (`.claude/agents/document-concept-extractor.md`)

### Workflow
1. Read document content
2. Extract distinct concepts (technical terms, market dynamics, theories)
3. Categorize by domain:
   - `technical_analysis` (RSI, support/resistance, volume analysis)
   - `macro_economics` (DXY, treasury yields, Fed policy)
   - `market_psychology` (FOMO, profit-taking, sentiment)
   - `fundamental_analysis` (ETF inflows, on-chain metrics)
   - `risk_management` (leverage, liquidations, position sizing)
4. For each concept:
   - Check if already in knowledge graph
   - Identify prerequisites from knowledge graph
   - Score priority (0-100) based on:
     - Prerequisite readiness (ready concepts scored higher)
     - Portfolio relevance (ETH concepts scored higher if user holds ETH)
     - Complexity (simpler concepts first)
     - Recency (concepts appearing early in document scored higher)
5. Export structured data via LCL

### LCL Exports
```
#LCL_EXPORT_CRITICAL: total_concepts_extracted::9
#LCL_EXPORT_CRITICAL: concepts_ready::4
#LCL_EXPORT_CRITICAL: concepts_blocked::5
#LCL_EXPORT_CRITICAL: extraction_data::[JSON array of concepts]
#LCL_EXPORT_FIRM: source_document::financial-readings/eth-oct25-pullback.md
#LCL_EXPORT_FIRM: categories_found::[technical_analysis, macro_economics, market_psychology, risk_management]
```

---

## Phase 1: Queue Creation

### Purpose
Create persistent teaching queue with priorities, prerequisites, and status tracking.

### Workflow
1. Receive extraction data from Phase 0 (via LCL)
2. Generate queue filename from source document:
   - `financial-readings/eth-oct25-pullback.md` → `eth-oct25-pullback.json`
3. Create `concepts/teaching-queues/{filename}.json` with structure from `queue-schema.md`
4. For each concept:
   - Set status: `ready` if no prerequisites or all satisfied, else `blocked`
   - Add to `teaching_path.recommended_sequence` based on priority score
   - Link related concepts for synergy detection
5. Write queue file
6. Export queue metadata via LCL

### Queue File Example
See `queue-schema.md` for full structure.

Brief excerpt:
```json
{
  "source_document": "financial-readings/eth-oct25-pullback.md",
  "total_concepts": 9,
  "completed": 0,
  "outstanding": 9,
  "sessions": [
    {
      "session_id": "teach_001",
      "concept_id": "support-resistance-levels",
      "status": "ready",
      "priority": 95,
      "prerequisites": [],
      "estimated_duration_min": 15
    },
    ...
  ]
}
```

### LCL Exports
```
#LCL_EXPORT_CRITICAL: queue_created::true
#LCL_EXPORT_CRITICAL: queue_file_path::concepts/teaching-queues/eth-oct25-pullback.json
#LCL_EXPORT_CRITICAL: ready_concepts::4
#LCL_EXPORT_FIRM: total_concepts::9
```

---

## Phase 2: Interactive Menu Presentation

### Purpose
Present user with learning options, handle navigation, allow filtering.

### Workflow
1. Read queue file from Phase 1
2. Present formatted menu:

```
📚 Teaching Queue: eth-oct25-pullback.md
Extracted 9 concepts across 4 categories
Progress: 0/9 completed (0%)

━━━ READY TO LEARN (4 concepts) ━━━

[1] Support and Resistance Levels
    Category: Technical Analysis
    Priority: 95/100 | Est: 15 min
    Prerequisites: None ✓

[2] ETF Inflows and Price Impact
    Category: Fundamental Analysis
    Priority: 70/100 | Est: 20 min
    Prerequisites: None ✓

[3] Leverage in Crypto Trading
    Category: Risk Management
    Priority: 65/100 | Est: 25 min
    Prerequisites: None ✓

[4] Risk-On/Risk-Off Market Dynamics
    Category: Macro Economics
    Priority: 60/100 | Est: 20 min
    Prerequisites: None ✓

━━━ BLOCKED (5 concepts - need prerequisites) ━━━

[5] Overbought Indicators (RSI)
    Prerequisites: support-resistance-levels ⏸

[6] Liquidation Cascades
    Prerequisites: support-resistance-levels, leverage-crypto-trading ⏸

[7] USD Strength Impact on Crypto
    Prerequisites: risk-on-risk-off-dynamics ⏸

[8] Profit-Taking Mechanics
    Prerequisites: support-resistance-levels ⏸

[9] Asset Correlation (ETH/AI Stocks)
    Prerequisites: risk-on-risk-off-dynamics ⏸

━━━ OPTIONS ━━━

Type number (1-9) to learn that concept
Type "next" for highest priority ready concept
Type "list tech" for technical analysis concepts only
Type "list macro" for macro economics concepts only
Type "list ready" to show only ready concepts
Type "progress" to see detailed progress
Type "quit" to save queue and exit

Your choice:
```

3. Wait for user input
4. Parse command:
   - Number (1-9) → Validate not blocked → Proceed to Phase 3
   - "next" → Select highest priority ready concept → Phase 3
   - "list [category]" → Filter and re-display menu
   - "progress" → Show detailed progress report
   - "quit" → Exit gracefully

### Input Validation
```
IF user selects blocked concept:
  WARN: "This concept requires: {prerequisites}
         Learn these first:
         - {prerequisite_1} [Type '{number}' to learn]
         - {prerequisite_2} [Type '{number}' to learn]"

  RE-PROMPT menu

IF user selects ready concept:
  PROCEED to Phase 3
```

### LCL Exports
```
#LCL_EXPORT_CRITICAL: user_selection::support-resistance-levels
#LCL_EXPORT_CRITICAL: session_id::teach_001
#LCL_EXPORT_FIRM: selection_method::manual | auto_next
```

---

## Phase 3: Single-Session Teaching Execution

### Purpose
Teach selected concept using standard single-session workflow, then return to queue.

### Workflow
1. Receive user selection from Phase 2 (via LCL)
2. Extract concept details from queue:
   - `concept_id`: "support-resistance-levels"
   - `session_id`: "teach_001"
3. **Call standard single-session teaching**:
   ```
   Execute phases from response-awareness-teach.md:
     - Phase 0: Understanding Assessment
     - Phase 1: Concept Exploration
     - Phase 2: Explanation Synthesis
     - Phase 3: Explanation Delivery
     - Phase 4: Verification
     - Phase 5: Knowledge Persistence
   ```
4. After single-session completes:
   - Receive mastery level (surface/functional/deep)
   - Update queue (Phase 4)

### Integration with Single-Session
```
# Pass context to single-session phases
#LCL: concept_to_teach::support-resistance-levels
#LCL: source_queue::eth-oct25-pullback.json
#LCL: session_id::teach_001
#LCL: multi_session_mode::true

# Single-session runs normally...

# Receive back from single-session Phase 5
#LCL: mastery_level_achieved::functional
#LCL: session_completed::true
#LCL: learned_date::2025-10-08
```

### LCL Exports
```
#LCL_EXPORT_CRITICAL: teaching_session_complete::true
#LCL_EXPORT_CRITICAL: mastery_achieved::functional
#LCL_EXPORT_FIRM: concept_learned::support-resistance-levels
```

---

## Phase 4: Queue Update & Progress Tracking

### Purpose
Update queue after each session, unblock dependent concepts, show progress.

### Workflow
1. Read queue file
2. Update completed session:
   ```json
   {
     "session_id": "teach_001",
     "status": "completed",  // Changed from "ready"
     "completed_date": "2025-10-08",
     "mastery_achieved": "functional",
     "actual_duration_min": 18
   }
   ```
3. Increment counters:
   ```json
   {
     "completed": 1,  // Was 0
     "outstanding": 8  // Was 9
   }
   ```
4. **Check for unblocking**:
   ```python
   FOR EACH blocked_concept IN queue:
       IF all(prereq in completed_concepts):
           blocked_concept.status = "ready"
           newly_ready.append(blocked_concept)
   ```
5. Re-score priorities (optional - simpler just keep original)
6. Write updated queue file
7. Present progress update to user:

```
✅ Session Complete: Support and Resistance Levels
Mastery achieved: Functional
Duration: 18 minutes

📊 Progress: 1/9 concepts completed (11%)

🆕 NEW CONCEPTS READY (2 unlocked):
  [5] Overbought Indicators (RSI) - Priority: 90
  [8] Profit-Taking Mechanics - Priority: 75

Next recommended: Overbought Indicators (RSI)
Continue learning? [y/n]
```

8. If user says "y", return to Phase 2 (menu)
9. If user says "n", exit gracefully:
   ```
   Queue saved: concepts/teaching-queues/eth-oct25-pullback.json
   Resume anytime with: /response-awareness-teach financial-readings/eth-oct25-pullback.md
   ```

### LCL Exports
```
#LCL_EXPORT_CRITICAL: queue_updated::true
#LCL_EXPORT_CRITICAL: newly_ready_concepts::2
#LCL_EXPORT_CRITICAL: progress_pct::11
#LCL_EXPORT_FIRM: completed_count::1
#LCL_EXPORT_FIRM: outstanding_count::8
```

---

## Phase 5: Synergy Detection (Optional Enhancement)

### Purpose
Alert user to related concepts that should be learned together for better understanding.

### Workflow
When user selects a concept, check `related_concepts` field:

```json
{
  "concept_id": "liquidation-cascades",
  "related_concepts": ["leverage-crypto-trading", "support-resistance-levels"]
}
```

If related concept is not yet learned AND is ready:
```
🔗 SYNERGY ALERT

You selected: Liquidation Cascades

Related concept available: Leverage in Crypto Trading
Learning this FIRST will make Liquidation Cascades easier to understand
(shared mental model: how leverage amplifies price movements)

Switch to Leverage first? [y/n]
```

This prevents learning concepts out of natural order when they have strong dependencies.

---

## Error Handling

### Document Parse Failure
```
IF document_concept_extractor returns < 2 concepts:
  ERROR: "Document too simple for multi-session teaching.
          Only 1 concept found: {concept}

          Try single-session instead:
          /response-awareness-teach {concept}"

  FALLBACK: Offer to teach that one concept directly
```

### Queue File Corruption
```
IF queue file exists but JSON invalid:
  ERROR: "Queue file corrupted: {file_path}

          Options:
          1. Delete and re-extract: [y/n]
          2. Manual repair: vim {file_path}
          3. Exit: [e]"
```

### All Concepts Blocked
```
IF ready_concepts == 0 AND outstanding > 0:
  ERROR: "All concepts require prerequisites not yet learned.

          Missing foundational knowledge:
          - {prerequisite_1} (needed by 3 concepts)
          - {prerequisite_2} (needed by 2 concepts)

          Learn these first, then retry."
```

---

## Resuming Previous Queue

### Detection
When user runs `/response-awareness-teach financial-readings/eth-oct25-pullback.md`:

1. Check if queue already exists: `concepts/teaching-queues/eth-oct25-pullback.json`
2. If yes:
   ```
   📚 Existing teaching queue found for this document.

   Progress: 3/9 concepts completed (33%)
   Last session: 2025-10-08

   Resume where you left off? [y/n]

   [y] Continue from concept #4
   [n] Start fresh (deletes progress)
   ```
3. If user says "y", load queue and jump to Phase 2 (menu)
4. If user says "n", delete old queue and restart from Phase 0

### Queue Expiry (Optional)
```
IF queue.last_updated > 30 days ago:
  WARN: "This queue is 45 days old.
         Some concepts may have decayed (T+30 verification overdue).

         Refresh queue? [y/n]"
```

---

## Integration with Knowledge Graph

After each session completion, update `concepts/knowledge-graph.json`:

```json
{
  "concepts": [
    {
      "id": "support-resistance-levels",
      "mastery": "functional",
      "source": "teaching_queue_eth_oct25_pullback",
      "learned_date": "2025-10-08",
      "next_verification": "2025-11-08",
      "teaching_queue": "eth-oct25-pullback.json",
      "session_id": "teach_001"
    }
  ]
}
```

This allows:
- Tracking which concepts came from which document
- T+30/60/90 verification scheduling (existing system)
- Preventing re-learning already mastered concepts

---

## Command Flow Summary

```
User: /response-awareness-teach financial-readings/eth-oct25-pullback.md

Router (Phase 0A):
  ✓ Detect: input_type = "document"
  ✓ Route: multi-session mode
  ✓ Load: response-awareness-teach-multi/core.md

Multi-Session Phase 0:
  ✓ Deploy: document-concept-extractor agent
  ✓ Extract: 9 concepts from document
  ✓ Export: concepts list via LCL

Multi-Session Phase 1:
  ✓ Create: teaching queue JSON file
  ✓ Status: 4 ready, 5 blocked
  ✓ Export: queue metadata via LCL

Multi-Session Phase 2:
  ✓ Present: interactive menu to user
  ✓ User selects: "1" (Support/Resistance)
  ✓ Validate: concept is ready ✓
  ✓ Export: user selection via LCL

Multi-Session Phase 3:
  ✓ Call: Standard single-session teaching
  ✓ Teach: Support/Resistance (15-20 min)
  ✓ Verify: Mastery achieved = functional
  ✓ Export: session results via LCL

Multi-Session Phase 4:
  ✓ Update: queue file (1/9 completed)
  ✓ Unblock: 2 concepts now ready
  ✓ Present: progress + menu
  ✓ User continues or exits

Loop: Phases 2-4 repeat until all 9 concepts completed
```

---

## Success Criteria

✅ **Document parsed** with ≥2 concepts extracted
✅ **Queue created** with priorities and prerequisites
✅ **User can navigate** via menu, filters, and direct selection
✅ **Prerequisites enforced** - blocked concepts can't be taught early
✅ **Progress tracked** - completed/outstanding counts accurate
✅ **Queue persists** - can resume across multiple sessions
✅ **Knowledge graph synced** - all learned concepts recorded
✅ **Backward compatible** - single-session mode unaffected

---

## Files Created/Modified

**Queue storage**:
- `concepts/teaching-queues/{document-name}.json`

**Knowledge graph update**:
- `concepts/knowledge-graph.json` (existing, gets new entries)

**Session logs**:
- `sessions/recent/{date}_{concept-name}.md` (via standard Phase 5)
