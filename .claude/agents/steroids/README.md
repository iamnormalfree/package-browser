# Steroids Program Agents

**Purpose**: Specialized agents for the Steroids Program - production excellence iteration engine

**Architecture**: 4-phase workflow with parallel iteration engine

---

## Agent Overview

### Phase 0: Interrogation Agent
**File**: `interrogation.md`
**Role**: Extract 80/20 leverage points through domain-specific speed questioning
**Output**: `context.json`
**Timeline**: 5-10 minutes

### Phase 1: Research Agent
**File**: `research.md`
**Role**: Gather competitive intelligence using MCP tools
**Output**: `research/` folder (competitive-landscape, best-practices, market-timing, expert-insights)
**Timeline**: 5-15 minutes
**Tools**: firecrawl_search, firecrawl_scrape

### Phase 2: Iteration Agents
**File**: `iteration.md`
**Role**: Attack problem from specific angle (10-100 agents run in parallel)
**Output**: `iterations/iteration-{N}-{type}.md` per agent
**Timeline**: 2-5 minutes per iteration (parallel execution)
**Types**:
- Core: First Principles, 10x Better, Contrarian, Execution Focus, Risk Mitigation
- Domain-specific: Distribution, Positioning, Entry Strategy, etc.

### Phase 3: Synthesis Agent
**File**: `synthesis.md`
**Role**: Combine all iterations into production-ready deliverable
**Output**: `FINAL.md` - The complete strategy
**Timeline**: 10-20 minutes
**Quality Bar**: Felix Dennis / Hormozi / Dalio / MJ win standard

---

## Workflow

```
Phase 0: Interrogation
    ↓
    Creates: context.json
    ↓
Phase 1: Research (MCP-powered)
    ↓
    Creates: research/ folder
    ↓
Phase 2: Iterations (10-100 parallel agents)
    ↓
    Creates: iterations/ folder with N files
    ↓
Phase 3: Synthesis
    ↓
    Creates: FINAL.md (Production deliverable)
```

---

## Output Structure

```
steroids/DDMMYYYY-{domain}-{session_id}/
├── context.json                          # Phase 0
├── research/                             # Phase 1
│   ├── competitive-landscape.md
│   ├── best-practices.md
│   ├── market-timing.md
│   ├── expert-insights.md
│   └── SUMMARY.md
├── iterations/                           # Phase 2
│   ├── iteration-01-first-principles.md
│   ├── iteration-02-10x.md
│   ├── iteration-03-contrarian.md
│   ├── iteration-04-execution.md
│   ├── iteration-05-risk.md
│   └── iteration-{N}-{type}.md
└── FINAL.md                              # Phase 3 (THE DELIVERABLE)
```

---

## Supported Domains

- **marketing** - Positioning, distribution, growth
- **trading** - Strategy, entry/exit, risk management
- **fitness** - Programming, recovery, adherence
- **content** - Topics, formats, distribution, monetization
- **product** - PMF, growth, retention
- **business** - Strategy, operations, scaling
- **tech** - Architecture, performance, security
- **career** - Market timing, positioning, negotiation

---

## Key Differences: Steroids vs Ideology

**Ideology** (learning system):
- Timeline: Months
- Output: Internalized knowledge
- User role: Student
- Philosophy: Evolving through experience

**Steroids** (execution engine):
- Timeline: Days
- Output: Production-ready deliverable
- User role: Executor
- Philosophy: Fixed (execute to win)

---

## Agent Principles

**Interrogation**:
- Speed over perfection (5-10 min max)
- Precision over exploration
- Force specificity

**Research**:
- Speed over depth (5-15 min)
- Parallel over sequential
- Quality over quantity

**Iteration**:
- Actionable over interesting
- Specific over general
- Evidence-based over speculative
- Focused (your lens only)

**Synthesis**:
- Synthesis over summary
- Executable over interesting
- Evidence over opinion
- Production-ready over draft

---

## Quality Standards

✅ Production-ready (execute immediately)
✅ Industry-dominating (competitive moat)
✅ Execution-focused (clear roadmap)
✅ Risk-mitigated (failure prevention)
✅ Evidence-based (cite sources)
✅ Metrics-driven (measurable success)

**Win Standard**: Would Felix Dennis, Alex Hormozi, Ray Dalio, or Michael Jordan approve?

---

## Usage

Agents are invoked by the orchestrator (`.claude/commands/steroids.md`).

User runs: `/steroids {domain} {iteration_count}`

Orchestrator deploys agents in sequence, each agent reads its instruction file and executes.

---

## Development Notes

**Created**: October 2025
**Purpose**: Transform incomplete ideas into production-ready, industry-dominating outputs
**Inspiration**: TPI methodology (Personalized Intelligence Systems) adapted for competitive execution

**Not for**: Learning, exploration, theory development
**For**: Winning, dominating, executing at production excellence level
