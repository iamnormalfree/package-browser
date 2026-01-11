# Strategic Plan: Tiered Response Awareness Framework

## Core Problem
Current framework (~1200 lines, 50+ tags) is overkill for most tasks. Need dynamic routing based on complexity.

## Architecture: Phase 0 as Universal Smart Router

### File Structure

**1. `response-awareness.md`** (~200 lines) - ALWAYS ENTRY POINT
- Universal Phase 0 that assesses task complexity
- Routes to appropriate tier (LIGHT/MEDIUM/HEAVY/FULL)
- Can escalate mid-execution if complexity emerges
- Contains: orchestration basics, LCL fundamentals, 5 core tags

**Complexity Scoring:**
```
SCORE = file_scope + requirement_clarity + integration_risk + change_type
0-1 = LIGHT
2-4 = MEDIUM
5-7 = HEAVY
8+ = FULL
```

### Tiered Tag Sets (By Actual Error Impact)

**2. `response-awareness-light.md`** (~150 lines, 5 tags)
Tags that catch 80% of errors in simple tasks:
- `#COMPLETION_DRIVE` - Most common error source
- `#QUESTION_SUPPRESSION` - Prevents wrong entire directions
- `#CARGO_CULT` - Pattern completion always active
- `#PATH_DECISION` - Even simple tasks have choices
- `#Potential_Issue` - Useful at any scale

Single-pass workflow, minimal orchestration.

**3. `response-awareness-medium.md`** (~400 lines, 15 tags)
Adds to light - handles 90% of real-world tasks:
- `#SPECIFICATION_REFRAME` - Scope misunderstanding risk
- `#DOMAIN_MIXING` - Technical accuracy matters
- `#CONSTRAINT_OVERRIDE` - More specific requirements
- `#SUNK_COST_COMPLETION` - More code = sunk cost risk
- `#CONTEXT_DEGRADED` - Longer sessions
- `#LCL_EXPORT_CRITICAL` - Cross-agent context management
- `#SUGGEST_*` family - Worth collecting suggestions
- `#FALSE_COMPLETION` - Multi-step completion risk
- `#RESOLUTION_PRESSURE` - Deploy continuation agent
- Plus light tags

Optional planning phase, basic synthesis.

**4. `response-awareness-heavy.md`** (~600 lines, 35 tags)
Adds to medium - complex but contained tasks:
- All path exploration tags (POISON_PATH, FIXED_FRAMING)
- Synthesis phase tags (PHANTOM_PATTERN, FALSE_FLUENCY, CONFIDENCE_DISSONANCE)
- Pattern conflict resolution tags
- Full LCL intensity system (CRITICAL/FIRM/CASUAL)
- Advanced verification protocols
- Plus medium + light tags

Full planning + synthesis phases.

**5. `response-awareness-full/`** - Directory with chunked files
For truly complex multi-domain orchestration:

- **`core.md`** (~200 lines) - Always loaded
  - Orchestration principles, phase sequencing, light tag set (failsafe)

- **`phase1-planning.md`** (~250 lines) - Load when Phase 1 starts
  - Planning tags only, multi-path exploration, interface analysis

- **`phase2-synthesis.md`** (~200 lines) - Load when Phase 2 starts
  - Synthesis tags, path selection methodology

- **`phase3-implementation.md`** (~300 lines) - Load when Phase 3 starts
  - Implementation tags (largest set), code execution patterns

- **`phase4-verification.md`** (~250 lines) - Load when Phase 4 starts
  - All verification protocols, tag resolution strategies

**Orchestrator workflow (FULL tier):**
1. Loads `core.md` + assessment
2. Loads `phase1-planning.md` → executes Phase 1 → clears from context
3. Loads `phase2-synthesis.md` → executes Phase 2 → clears
4. Loads `phase3-implementation.md` → executes Phase 3 → clears
5. Loads `phase4-verification.md` → executes Phase 4 → clears

*Never holds more than ~400 lines at once, even for complex tasks*

## Escalation Protocol

Router decisions aren't permanent:
```
Task starts → Router: "MEDIUM"
↓
Phase 1: Agent discovers multi-domain complexity
↓
Agent reports: "Complexity exceeds MEDIUM tier"
↓
Orchestrator: Escalate to HEAVY, reload appropriate phase files
```

## User Experience

```bash
# Smart routing (recommended - most common)
/response-awareness "fix login button"
→ Routes to LIGHT automatically

/response-awareness "add user authentication system"
→ Routes to HEAVY automatically

# Manual override if user knows complexity
/response-awareness-light "quick fix"
/response-awareness-medium "moderate feature"
/response-awareness-heavy "complex single-domain"
/response-awareness-full "multi-domain architecture change"
```

## Tag Lifecycle Remains Same

All tiers follow same lifecycle:
- Tags marked during generation
- Resolved in verification phase
- Only PATH_DECISION/PATH_RATIONALE persist as documentation
- Processing tags removed from final code

## Implementation Priority

1. Build smart router (`response-awareness.md`) first
2. Refactor existing into MEDIUM tier (baseline)
3. Create LIGHT (subset of medium)
4. Create HEAVY (superset of medium)
5. Chunk FULL into directory structure

## Key Benefits

- **Appropriate complexity**: Don't invoke 50-tag system for button fix
- **Context efficiency**: Even complex tasks never hold full framework
- **Progressive enhancement**: Can escalate if complexity emerges
- **Clear user mental model**: Complexity tiers are intuitive
- **Better performance**: Less context = faster processing

## Current Status

- Optimized wording completed (not pushed to git)
- 6 new critical tags added (not pushed to git)
- All changes staged for new branch
- Ready to restructure into tiered system

## Next Steps

1. Create new git branch for tiered restructure
2. Implement router as universal entry point
3. Refactor existing files into tier structure
4. Test routing logic with sample tasks
5. Document tier selection criteria
