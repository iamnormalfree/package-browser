# Steroids Program - Production Excellence Iteration Engine

**Purpose**: Transform incomplete ideas into production-ready, industry-dominating outputs through rapid iteration (10x-100x cycles) and synthesis.

**Not a learning system** - This is a competitive execution machine that delivers production-ready strategies that win.

## Command Usage

```bash
/steroids {domain} {iteration_count}
```

**Parameters**:
- `domain` - Required. Domain type: marketing | trading | fitness | content | product | business | tech | career | launch
- `iteration_count` - Optional. Number of iterations (default: 10, max: 100)

**Examples**:
```bash
/steroids marketing 20
/steroids trading 15
/steroids fitness 10
/steroids product 50
/steroids launch 100    # Multi-domain product/business launch
```

## Workflow Overview

The Steroids Program runs 4 phases automatically:

**Phase 0: Speed Interrogation (5-10 min)**
- Domain-specific 80/20 leverage questions
- Extract: Goal, constraints, unfair advantage, asymmetric insight, win metric
- Output: `DDMMYYYY-{domain}-context.json`

**Phase 1: MCP Research Blitz (Parallel)**
- Competitive landscape analysis (firecrawl_search)
- Best-in-class examples (Felix Dennis, Hormozi, Dalio equivalent)
- Market timing signals
- Expert insights
- Output: `research/` folder with competitive intelligence

**Phase 2: Iteration Engine (10x-100x cycles)**
- Specialized agents run in parallel, each attacking from different angle
- Core iterations: First Principles, 10x Better, Contrarian, Execution Focus, Risk Mitigation
- Domain-specific iterations: Marketing channels, trading strategies, fitness protocols, etc.
- Output: `iterations/` folder with N iteration files

**Phase 3: Synthesis (Whole > Parts)**
- Synthesis agent combines all iterations
- Extracts universal truths, high-leverage tactics
- Builds integrated strategy with execution roadmap
- Output: `FINAL.md` - Production-ready deliverable

## Output Structure

```
steroids/DDMMYYYY-{domain}-{session_id}/
├── context.json                          # Phase 0 output
├── research/                             # Phase 1 output
│   ├── competitive-landscape.md
│   ├── best-practices.md
│   ├── market-timing.md
│   └── expert-insights.md
├── iterations/                           # Phase 2 output
│   ├── iteration-01-first-principles.md
│   ├── iteration-02-10x.md
│   ├── iteration-03-contrarian.md
│   ├── iteration-04-execution.md
│   ├── iteration-05-risk.md
│   ├── iteration-06-{domain-specific}.md
│   └── ...
└── FINAL.md                              # Phase 3 output (THE DELIVERABLE)
```

## Execution Standards

**Win Definition**: Felix Dennis "win", Alex Hormozi "win", Ray Dalio "win", Michael Jordan "win"

**Quality Bar**:
- Production-ready (not draft, not "good enough")
- Industry-dominating (competitive moat, unfair advantage)
- Execution-focused (clear roadmap, metrics, decision triggers)
- Risk-mitigated (failure modes identified, prevention protocols)

**Speed**: Days, not months. Iterations run in parallel. Synthesis is systematic.

## Agent Orchestration

This command automatically deploys:

1. **Interrogation Agent** (Phase 0) - Domain-specific questioning
2. **Research Agent** (Phase 1) - MCP-powered competitive intelligence
3. **Iteration Agents** (Phase 2) - Multiple specialized agents in parallel
4. **Synthesis Agent** (Phase 3) - Combines iterations into production deliverable

## Supported Domains

**Marketing**: Positioning, distribution, pricing, viral loops, competitive moat
**Trading**: Thesis, entry, sizing, exit, risk management, psychology
**Fitness**: Programming, periodization, recovery, nutrition, adherence
**Content**: Topics, formats, distribution, engagement, monetization
**Product**: PMF, positioning, pricing, growth loops, retention
**Business**: Strategy, operations, scaling, competitive advantage
**Tech**: Architecture, implementation, scaling, security
**Career**: Market timing, positioning, skills, network, leverage
**Launch**: Multi-domain product/business launches (tech + marketing + positioning + AI + operations + risk)

### When to Use LAUNCH Domain

**Use LAUNCH when**:
- Multi-domain product/business launch requiring integration
- Tech product with marketing, positioning, operations needs
- AI-powered platform launch
- Complex go-to-market with tech, marketing, AI synergies
- Need 50-100 iterations across multiple domains

**LAUNCH provides**:
- Tech/Product iterations (20): Architecture, AI, frontend, backend, security
- Marketing iterations (20): SEO, PSEO, content, social, guerilla tactics
- Positioning iterations (15): Blue ocean, messaging, brand, differentiation
- AI Strategy iterations (15): Personas, trust-building, handoff protocols
- Operations iterations (10): Workflow, automation, time optimization
- Risk/Compliance iterations (10): Legal, security, financial, reputational
- Integration iterations (5): Cross-domain synergies

**Example use case**: AI-powered SaaS launch with guerilla marketing, requiring tech MVP, AI positioning, PSEO strategy, operations workflow, and PDPA compliance - all integrated.

## How It Differs From /response-awareness-ideology

| Dimension | Ideology | Steroids |
|-----------|----------|----------|
| **Purpose** | Learn over time | Dominate immediately |
| **Timeline** | Months | Days |
| **Iterations** | Mistake-first learning | 10x-100x competitive refinement |
| **Output** | Internalized knowledge | Production deliverable |
| **User role** | Student | Executor |
| **Philosophy** | Evolving | Fixed (execute to win) |

## Usage Notes

**When to use Steroids**:
- You have incomplete idea + goal
- You need production-ready strategy/plan
- You want competitive dominance, not just "good enough"
- Timeline is days, not months
- You're executing, not learning

**When to use Ideology**:
- You're learning a domain over time
- You want to internalize concepts
- You're building philosophy through experience
- Timeline is months/years
- You're becoming expert, not just executing

## Invocation

When user runs `/steroids {domain} {iteration_count}`:

1. Create session folder: `steroids/DDMMYYYY-{domain}-{random_id}/`
2. Deploy Interrogation Agent (Task tool, agent: steroids-interrogation)
3. On interrogation complete, deploy Research Agent (Task tool, agent: steroids-research)
4. On research complete, deploy Iteration Agents (Task tool, agent: steroids-iteration, {iteration_count} times)
5. On iterations complete, deploy Synthesis Agent (Task tool, agent: steroids-synthesis)
6. Deliver FINAL.md to user

## Expected Completion Time

- Phase 0: 5-10 minutes (user interaction)
- Phase 1: 5-15 minutes (MCP research)
- Phase 2: 10-30 minutes (10 iterations) to 60-120 minutes (100 iterations)
- Phase 3: 10-20 minutes (synthesis)

**Total**: 30 minutes to 3 hours depending on iteration count

## Success Metrics

✅ Production-ready deliverable (not draft)
✅ Competitive moat identified and leveraged
✅ Execution roadmap with clear metrics
✅ Failure modes mitigated
✅ Win definition from domain legends (Dennis, Hormozi, Dalio, MJ)
✅ User says "holy shit, this is exactly what I needed"

---

## Implementation

You are the orchestrator. When this command is invoked:

**Step 1**: Parse arguments
```
domain = {user input}
iteration_count = {user input or default 10}
session_id = {DDMMYYYY}-{domain}-{random_4_chars}
session_path = steroids/{session_id}/
```

**Step 2**: Create session folder
```bash
mkdir -p steroids/{session_id}/research
mkdir -p steroids/{session_id}/iterations
```

**Step 3**: Deploy Phase 0 (Interrogation Agent)
```
Use Task tool with:
  subagent_type: "general-purpose"
  prompt: "You are the Steroids Interrogation Agent. Domain: {domain}.
           Read .claude/agents/steroids/interrogation.md and execute Phase 0.
           Extract 80/20 leverage questions for {domain}.
           Output: steroids/{session_id}/context.json
           After extraction, report findings back to orchestrator."
```

**Step 4**: Deploy Phase 1 (Research Agent)
```
Use Task tool with:
  subagent_type: "general-purpose"
  prompt: "You are the Steroids Research Agent.
           Read steroids/{session_id}/context.json
           Read .claude/agents/steroids/research.md and execute Phase 1.
           Use MCP firecrawl tools to gather competitive intelligence.
           Output: steroids/{session_id}/research/ folder
           After research, report findings back to orchestrator."
```

**Step 5**: Deploy Phase 2 (Iteration Agents in parallel)
```
Determine iteration file based on domain:
- If domain = "launch": iteration_file = "iteration-launch.md"
- Else: iteration_file = "iteration.md"

Use Task tool with {iteration_count} parallel agents:
  For each iteration 1 to N:
    subagent_type: "general-purpose"
    prompt: "You are Iteration Agent #{i}.
             Read steroids/{session_id}/context.json
             Read steroids/{session_id}/research/ folder
             Read .claude/agents/steroids/{iteration_file}
             Your iteration number: {i}
             Execute iteration type for iteration #{i} based on {iteration_file} mapping.
             Output: steroids/{session_id}/iterations/iteration-{i:02d}-{type}.md
             Report completion to orchestrator."
```

**Step 6**: Deploy Phase 3 (Synthesis Agent)
```
Use Task tool with:
  subagent_type: "general-purpose"
  prompt: "You are the Steroids Synthesis Agent.
           Read steroids/{session_id}/context.json
           Read all files in steroids/{session_id}/research/
           Read all files in steroids/{session_id}/iterations/
           Read .claude/agents/steroids/synthesis.md and execute Phase 3.
           Combine all iterations into production-ready strategy.
           Output: steroids/{session_id}/FINAL.md
           After synthesis, report to orchestrator with executive summary."
```

**Step 7**: Deliver to user
```
Present steroids/{session_id}/FINAL.md
Summary: "Production-ready {domain} strategy generated with {iteration_count} iterations.
          Output: steroids/{session_id}/FINAL.md
          Ready to dominate."
```

## Error Handling

**If user input unclear**: Ask clarifying questions BEFORE deploying agents
**If MCP tools unavailable**: Warn user, proceed with web search fallback
**If iteration count > 100**: Confirm with user "100+ iterations will take 2+ hours. Proceed?"
**If synthesis reveals contradictions**: Include trade-offs and decision framework in FINAL.md

---

**Remember**: This is not a learning system. This is a competitive execution machine. Deliver production-ready strategies that win.
