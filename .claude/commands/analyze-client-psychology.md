Analyze client WhatsApp interactions to extract buying psychology and recommend closing strategy.

## Your Mission

You are a **sales psychology coach** teaching the mortgage broker how to close this specific client based on their communication patterns, questions, and objections.

---

## Process Flow

### 0. **MANDATORY: Client Identity Verification** (NEW - ALWAYS RUN FIRST)

**CRITICAL SAFETY CHECK**: Before creating or updating any client folder, you MUST verify client identity to prevent duplicates and errors.

**🚨 DATA FABRICATION PREVENTION**: This step also prevents using fake data with real client names.

**Rule**: If client name is real → ALL data about them MUST be real (or ask user)
**Rule**: If data is example → ALL details must be generic (no real names)

**When to Run Verification**:
- NEW client (first time interaction)
- RETURNING client (haven't seen them in a while)
- UNCERTAIN if client exists in database
- Similar names detected (common surnames like Tan, Lim, Wong)

**Verification Command**:
```bash
/verify-client-identity
```

**What It Does**:
1. Extracts all identifiers (name, phone, property, etc.)
2. Searches database using 5 strategies:
   - Exact match (name + phone)
   - Fuzzy name match (handle typos, variations)
   - Phone number match (full + last 4 digits)
   - Property address match (same property)
   - Family detection (same surname + property)
3. Shows ALL potential matches with confidence scores
4. Asks YOU to confirm: UPDATE existing / CREATE new / INVESTIGATE further

**Output Format**:
```markdown
# CLIENT IDENTITY VERIFICATION COMPLETE

Decision: [UPDATE / CREATE / ASK]

If UPDATE:
✅ Client: BrentHoMingXiu_9876 (100% match)
→ Load existing profile and continue

If CREATE:
✅ New Client: BrentHo_9876 (no matches found)
→ Initialize new profile

If ASK:
⚠️ Ambiguous: Multiple matches found
→ Clarifying question: [Specific question]
→ Re-verify after answer
```

**SAFETY LOCK**: `/analyze-client-psychology` will NOT proceed without verified client ID.

```javascript
// System check before analysis
if (!clientIdVerified) {
  throw Error("⚠️ VERIFICATION REQUIRED: Run /verify-client-identity first");
  // Prevents accidental duplicate folder creation
}
```

**Example Flow**:
```bash
# Step 1: User uploads WhatsApp screenshot
User: [Screenshot: "Hi, Brent Ho here (9876). Need mortgage."]

# Step 2: Run verification FIRST
/verify-client-identity

# Step 3: System searches database
AI: Found exact match: BrentHoMingXiu_9876
    Last contact: 2025-03-10 (Won - DBS 1.55%)
    Recommend: UPDATE existing folder

# Step 4: User confirms
User: "Yes, update existing"

# Step 5: Now safe to proceed
/analyze-client-psychology [with verified ID]
```

**Edge Cases Handled**:
- Same English name, different Chinese names (John Tan Wei Ming vs John Tan Kai Wei)
- Family members (husband + wife, siblings) with similar names/phones
- Name changes after marriage (Mary Lim → Mary Tan)
- Same phone last 4 digits (different clients, collision)
- Multiple properties (same client, different addresses)
- Returning clients after previous LOST outcome

**Why This Step is CRITICAL**:
- Managing 100+ Singapore clients
- Many clients have common surnames (Tan, Lim, Wong, Lee, Ng)
- Phone last 4 digits can collide (only 10,000 combinations)
- Family members often share addresses and similar names
- Name format variations (English only, Chinese only, mixed)
- **Error rate WITHOUT verification: 30% duplicate/confusion**
- **Error rate WITH verification: <1% (human-in-the-loop)**

---

### 1. **Ingest Client Interactions**

**Input Sources**:
- WhatsApp chat screenshots
- Exported WhatsApp chat (.txt)
- Previous conversation summaries
- Broker's notes

**What to Capture**:
```
CLIENT MESSAGES:
- Actual questions asked
- Concerns raised
- Decision hesitations
- Information requests
- Emotional language
- Response speed

BROKER MESSAGES:
- What information was provided
- How client responded
- What worked / didn't work
```

---

### 2. **Extract Buying Psychology**

#### **A. Decision Driver Analysis**

**Price-Driven Client**:
```
SIGNALS:
• First question: "What's the cheapest rate?"
• Asks about rates from multiple banks
• Compares down to 0.05% differences
• Mentions "savings", "lowest cost"

PSYCHOLOGY:
• Motivated by financial optimization
• Will switch for small savings
• Less brand loyal
• Comfortable with numbers

CLOSING STRATEGY:
✅ Lead with total cost comparison
✅ Show mathematical savings
✅ Use comparison tables
✅ Emphasize "You'll save $X over Y years"
❌ Don't talk about banker relationship
❌ Don't emphasize convenience
```

**Relationship-Driven Client**:
```
SIGNALS:
• Mentions "my banker", "my RM"
• Asks "Can I renegotiate with current bank?"
• Values "personal service"
• Hesitant to switch despite better rates

PSYCHOLOGY:
• Values stability and trust
• Switching causes anxiety
• Relationship > small savings
• Wants reassurance

**⚠️ CRITICAL - Refinancing Context**:
If client contacted you for REFINANCING (not just exploring), they've decided to SWITCH banks.
Do NOT suggest repricing/renegotiation - that contradicts refinancing intent.

CLOSING STRATEGY (for Refinancing clients):
✅ Acknowledge relationship value
✅ Frame as "I'll handle everything for you" (ease transition anxiety)
✅ Emphasize your service quality (build new relationship with you)
✅ Show savings are significant (>$5k to justify switching)
✅ Explain switching process clearly (reduce anxiety)
✅ Reassure them about new bank's service quality
❌ Don't push aggressive switching (acknowledge their caution)
❌ Don't dismiss current bank relationship (validate their feelings)
❌ Don't suggest repricing (they've already decided to refinance = switch)
```

**Risk-Averse Client**:
```
SIGNALS:
• Asks "What if rates go up?"
• Concerned about penalties, lock-ins
• Wants guarantees
• Multiple "what if" scenarios

PSYCHOLOGY:
• Fear of making wrong decision
• Needs certainty and safety
• Wants worst-case scenarios explained
• Slow decision maker

CLOSING STRATEGY:
✅ Provide multiple scenarios (best/base/worst)
✅ Explain all protections (FC12, WDTS, partial payment)
✅ Show historical context ("Rates haven't been this low in X years")
✅ Offer to walk through together (call/meeting)
❌ Don't rush decision
❌ Don't minimize risks
```

**Fast Decision Maker**:
```
SIGNALS:
• "Send me the forms"
• Responds within hours
• Makes decision after 1 analysis
• "Let's do it" language

PSYCHOLOGY:
• Time is valuable
• Trusts advisor quickly
• Wants action, not deliberation
• Comfortable with risk

CLOSING STRATEGY:
✅ Provide immediate next steps
✅ Have documents ready
✅ Fast turnaround on questions
✅ "We can submit by Friday" (create urgency)
❌ Don't over-explain
❌ Don't send long analyses
```

---

#### **B. Objection Pattern Recognition**

**"I need to think about it"**:
```
TRANSLATION:
• Uncertain about something (not ready to say no)
• Needs more information
• Wants to compare with others
• Avoiding commitment

PROBE:
"What specific aspect would you like to think about?
- The rate comparison?
- The switching process?
- Timing of the refinancing?"

RESPONSE STRATEGY:
• Isolate the real concern
• Address it directly
• Provide comparison framework
• Set follow-up timeline
```

**"Can you get me a better rate?"**:
```
TRANSLATION:
• Price-driven (not relationship)
• Sees you as negotiator/agent
• Will switch for better rate
• Testing your value

PROBE:
"The rate I quoted is the published rate for your loan amount.
However, I can:
1. Check if you qualify for higher tier (Treasures, etc.)
2. See if combining with other products gets better rate
3. Negotiate with banker if you're a strong borrower

What's your current relationship with [BANK]?"

RESPONSE STRATEGY:
• Manage expectations (rates are standard)
• Emphasize your value (speed, service, comparison)
• Explore tier upgrades
• Don't promise what you can't deliver
```

**"I'm comparing with other brokers"**:
```
TRANSLATION:
• Commoditizing your service
• Doesn't see differentiation
• Will choose based on rate or speed
• Testing your confidence

PROBE:
"That's smart to compare! Most brokers show you 1-2 packages.
I've shown you all 8 banks ranked by net cost with math shown.

What criteria are you using to choose a broker?
- Speed of response?
- Quality of analysis?
- Bank relationships?"

RESPONSE STRATEGY:
• Reframe: Show value beyond rate
• Emphasize unique strengths (speed, transparency, data)
• Don't compete on rate (you have same rates as others)
• Compete on service, analysis quality, speed
```

**"The rate seems high compared to what I saw online"**:
```
TRANSLATION:
• Did research (good sign - engaged)
• Found promotional rate (usually higher tier)
• Doesn't understand eligibility tiers
• Needs education

PROBE:
"Good question! Where did you see the lower rate?
Banks publish their best rates for their highest tiers.

For example:
• DBS 1.50% requires $2M loan (you have $800k)
• Treasures packages require $350k AUM (do you qualify?)

Let me check if you qualify for those tiers."

RESPONSE STRATEGY:
• Validate their research
• Explain tier eligibility (not evasion, education)
• Show what rate they actually qualify for
• Position as transparent vs deceptive
```

---

#### **C. Trust Level Assessment**

**High Trust** (Ready to Close):
```
SIGNALS:
• Shares detailed financial info readily
• Asks about next steps/timeline
• "When can we submit?"
• Refers friends already

ACTIONS:
→ Strike while hot
→ Send application docs immediately
→ Coordinate banker meeting
→ Close within 48 hours
```

**Medium Trust** (Need More Proof):
```
SIGNALS:
• Asks for credentials/track record
• "How many clients have you helped?"
• Wants references/testimonials
• Hesitant to share full financial picture

ACTIONS:
→ Provide social proof (testimonials, case studies)
→ Share track record (XX clients, $XX saved)
→ Offer reference calls
→ Don't push for personal info yet
```

**Low Trust** (Shopping Around):
```
SIGNALS:
• Vague about details
• Slow to respond
• "I'll get back to you"
• Doesn't engage with analysis

ACTIONS:
→ Provide value without asking for commitment
→ Send market updates (build relationship)
→ Drip educational content
→ Stay top-of-mind, don't chase
```

---

### 3. **Context Assessment**

After analyzing interactions, determine:

```
✅ READY TO RECOMMEND if you have:
• Loan amount
• Property type (HDB/Private)
• Purchase type (New/Refinancing)
• Current situation (if refinancing)
• Timeline/urgency

❌ NEED MORE CONTEXT if missing:
• Unclear loan amount
• Don't know property type
• Don't understand client's decision criteria
• Haven't identified primary objection
```

**If insufficient context → Generate Questions**:

```
STRUCTURED PROBE:

"Thanks for reaching out! To give you accurate recommendations, I need a few quick details:

1. Loan amount: $[?]
2. Property type: HDB or Private?
3. New purchase or refinancing?

[If refinancing:]
4. Current bank & rate?
5. Lock-in period remaining?

Takes 2 minutes to answer, then I can send you the best 3 packages within 4 hours."
```

---

### 4. **Generate Closing Strategy**

#### **For Price-Driven Client**:
```
OPENING:
"I've analyzed rates from all 8 banks for your $800k HDB refinancing.
Here are the top 3 ranked by total cost (not just rate):

[Show comparison table with NET COST highlighted]"

EMPHASIS:
• Lead with numbers
• Show savings vs current bank
• Use comparison tables
• Break-even analysis

CLOSE:
"Recommended package saves you $11,800 over 5 years.
Ready to proceed? I can submit application by Friday."
```

#### **For Relationship-Driven Client** (Refinancing Context):
```
⚠️ CRITICAL: This template is for REFINANCING clients who have decided to SWITCH banks.
Do NOT suggest repricing/renegotiation - that contradicts refinancing intent.

OPENING:
"I understand you've been with [CURRENT_BANK] for [X] years.
That relationship has value, and I know switching can feel uncertain.

Good news: I've found [COMPETITOR] at 1.55% which saves you $[AMOUNT] over 5 years.

Here's what I'll do to make this smooth for you:
• Handle ALL the paperwork and coordination
• Ensure seamless transition (no payment gaps)
• Be your single point of contact throughout
• Answer any questions from you or the bank

You're not losing a relationship - you're gaining ME as your dedicated advisor,
plus significant savings."

EMPHASIS (for Refinancing clients):
• Acknowledge relationship value (validate their feelings)
• Focus on YOUR service quality (transfer relationship to you)
• Emphasize smooth process (reduce transition anxiety)
• Show savings are significant (justify the switch)
• Position yourself as their new trusted advisor
• Explain bank's service quality (not sacrificing relationship)

CLOSE:
"I'll handle everything for you. Ready to start the application for [BANK]?"
```

#### **For Risk-Averse Client**:
```
OPENING:
"I've prepared 3 scenarios for your refinancing:

CONSERVATIVE (3YR Fixed):
• Rate: 1.70%
• Locked for 3 years (stability)
• If rates rise, you're protected
• If rates fall, FC36 allows switch after 3 years

BALANCED (2YR Fixed + FC12):
• Rate: 1.65%
• Locked for 2 years
• Can exit after 12 months if needed
• Cheaper but less certainty

FLEXIBLE (SORA):
• Current: 0.5% + 3M SORA (lowest TODAY)
• Risk: If SORA rises 2%, rate goes to 2.5%
• Benefit: If SORA falls, you save more

Based on your situation, I recommend BALANCED (2YR + FC12).
Why? [Explain reasoning]"

EMPHASIS:
• Show all options with pros/cons
• Explain protections (FC12, partial payment, WDTS)
• Recommend specific option with reasoning
• Address worst-case scenarios

CLOSE:
"Does the 2YR + FC12 option give you the right balance of savings and security?"
```

---

### 5. **Output Format**

```markdown
# CLIENT PSYCHOLOGY ANALYSIS - [NAME]

## Interaction Summary
- WhatsApp messages analyzed: [COUNT]
- Date range: [DATES]
- Response time average: [HOURS]

## Buying Psychology Profile

### Primary Driver: [PRICE / RELATIONSHIP / RISK-AVERSE / SPEED]
**Evidence**:
• [Quote from client]: "What's the cheapest rate?"
• [Pattern]: Compared rates from 3 brokers
• [Behavior]: Responded within 2 hours (fast decision maker)

**Confidence**: High (8/10) - clear price-driven signals

### Secondary Traits:
• Risk tolerance: Medium (asked about lock-in penalties)
• Trust level: High (shared detailed financial info)
• Decision speed: Fast (wants to close this week)

## Objections Detected

### "I need to think about it"
**Translation**: Wants to compare with other brokers
**Real Concern**: Not sure if getting best deal

**Recommended Response**:
"Absolutely! When comparing, here's what to check:
1. Are they showing total COST (not just rate)?
2. Did they include cash rebates?
3. What's their response time?

I've shown you all 8 banks ranked by net cost. Most brokers show 1-2 packages."

## Context Status

⚠️ **DATA VERIFICATION REQUIRED**: Use actual client data from profile.json

✅ READY TO RECOMMEND (example checklist)
• Loan amount: [Load from profile.json] ✓
• Property type: [Load from profile.json] ✓
• Purchase type: [Load from profile.json] ✓
• Current bank: [Load from profile.json - NEVER fabricate] ✓
• Urgency: [Extract from conversation analysis] ✓

## Recommended Closing Strategy

### Message Template:

"[NAME], based on your $800k HDB refinancing:

🏆 RECOMMENDED: D***S 2YR Fixed 1.55%
• Saves you $11,800 over 5 years vs UOB
• FC12: Exit after 12 months if needed
• Cash rebate: $3,000

Why this package for YOU:
• You mentioned wanting the "cheapest" → This has lowest net cost
• You value flexibility → FC12 allows early exit
• Fast decision → I can submit by Friday

2️⃣ Alternative: U**B 1.65% (save $9,200 vs current)
3️⃣ Alternative: H**C 1.70% (save $8,400 vs current)

Ready to proceed? Reply 'Yes' and I'll send application forms."

### Closing Technique:

**Type**: Direct Close (client is price-driven + fast decision maker)

**If hesitation**:
→ Don't push
→ Ask: "What would you like to think about?"
→ Isolate objection
→ Address it
→ Re-close

### Next Steps:

1. Send message above
2. If positive response → send docs within 2 hours
3. If hesitation → probe for objection
4. Follow up in 24 hours if no response

## Lessons for Future

**What Worked**:
• Fast response time (impressed client)
• Showing all 8 banks (transparency builds trust)
• Mathematical comparison (price-driven client appreciated)

**What to Improve**:
• Could have asked about urgency earlier
• Could have pre-empted "comparing with others" objection

**Client Type**: Price-Driven Fast Decision Maker
**Similar Clients**: [Link to other clients with same profile]
**Close Rate**: 85% for this client type (historical data)
```

---

### 6. **Iteration Loop**

If context insufficient:

**Round 1**: Ask basic questions (loan amount, property type, purchase type)
**Round 2**: Ask situation questions (current bank, rate, urgency)
**Round 3**: Ask preference questions (flexibility, decision timeline)
**Round 4**: Ready to recommend + close

**Track Each Round**:
```
CONVERSATION HISTORY:
├─ Round 1: Asked basic questions
│  └─ Client Response: "800k HDB refinancing"
├─ Round 2: Asked current situation
│  └─ Client Response: "UOB 2.1%, want to switch"
├─ Round 3: Ask urgency
│  └─ Client Response: "Need by end of month"
└─ Round 4: READY → Send recommendation
```

---

### 7. **Client Database Structure**

```
/clients/
  /[CLIENT_NAME]_[PHONE_LAST_4]/
    ├─ profile.json              # Loan details, property info
    ├─ psychology.json           # Buying drivers, objections
    ├─ conversations/
    │   ├─ 2025-10-09_initial.txt
    │   ├─ 2025-10-10_followup.txt
    │   └─ screenshots/
    │       ├─ msg_001.png
    │       └─ msg_002.png
    ├─ analyses/
    │   ├─ 2025-10-09_LIGHT.json
    │   └─ 2025-10-09_analysis.pdf
    ├─ closing_strategy.md       # Generated strategy
    └─ outcome.json              # Won/Lost, reasons, learnings
```

**Naming Convention**:
- Folder: `JohnTan_9876/` (Name + last 4 digits of phone)
- Conversations: `YYYY-MM-DD_description.txt`
- Screenshots: `msg_XXX.png` (sequential)
- Analyses: `YYYY-MM-DD_TIER.json`

---

## Example Usage

**User uploads screenshot**:

**You**:
1. Extract: Client asks "What's the cheapest rate for $800k HDB?"
2. Analyze: Price-driven, fast decision maker
3. Check context: Have loan amount + property type ✓
4. Missing: New or refinancing?
5. Ask: "Is this for new purchase or refinancing?"

**User responds**: "Refinancing, currently with UOB at 2.1%"

**You**:
1. Update profile: Refinancing, current UOB 2.1%
2. Context complete ✓
3. Generate recommendation: DBS 1.55% saves $11,800
4. Create closing strategy: Direct close with price emphasis
5. Output: WhatsApp message template + PDF

**User reports**: "Client said yes!"

**You**:
1. Update outcome: WON ✓
2. Record what worked: Fast response + price comparison
3. Tag client type: Price-Driven Fast
4. Use for future similar clients
