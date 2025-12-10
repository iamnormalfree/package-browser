Product Requirements Document (PRD)
Project: “Mortgage Package Updater” Chrome Extension
Stakeholder / PM: You
Initial Build Team: Bolt (1 FE ext dev, 1 BE/automation dev)
Target Launch: MVP in 3 weeks

Problem & Goal
Bank package rates change daily. Today you manually copy WhatsApp texts from individual bankers and then hunt through Airtable to update rows. This is slow, error-prone, and leaves no audit trail.
Goal: A Chrome extension that ingests banker messages, lets an AI agent pre-match them to existing Airtable packages, provides a checkbox UI for you to confirm/adjust, then writes updates back while keeping versioned backups.

Users & Personas
• Primary (and only) user: Internal admin (you). Power user, comfortable with basic Airtable & manual fallback.
• Secondary (future): Additional admins once security is hardened.

Key Use-Cases / User Stories
ID	As a …	I want …	So that …
U1	Admin	to copy a banker’s WhatsApp text and paste into the extension	AI parses and suggests affected packages
U2	Admin	to pick the banker (e.g., “DBS”)	AI limits its search to matching bank aliases
U3	Admin	to see AI-proposed rows with checkboxes	I can deselect wrong matches
U4	Admin	to edit field values inline (rates, lock-in, min loan, remarks, etc.)	fine-tune before commit
U5	Admin	to click “Commit”	updates Airtable rows and logs a change set
U6	Admin	to view history and revert a change set	recover from bad updates
U7	Admin	to trigger/export a full Airtable backup (JSON) after each commit	keep snapshots

Functional Requirements
4.1 Authentication & Airtable Access
Chrome extension stores Airtable PAT (personal access token) encrypted in chrome.storage.sync.
Uses Airtable REST API v2 (/bases/{baseId}/tables/{tableId}/records).
Read, Update, Create permissions only on
BankPackages
table.
4.2 AI Parsing & Matching
Input: Free-form text (≤10 kB).
Selected banker alias list (e.g., DBS, D*****S).
Model: Locally-hosted OpenAI (via fetch) or HuggingFace Inference API; prompt engineering done client-side.
Tasks:
a. Extract structured entities: packageType, year1Rate, year2Rate, lockInYears, minLoan, etc.
b. Return a JSON array of candidate updates.
Row matching algorithm:
• Search Airtable for bankName = selected alias (support alias mapping) and similar lockInPeriod, minLoanAmount and packageType.
• Score by Levenshtein/string similarity; return top 5 per extracted package.
4.3 UI Flows
Step	UI Component
A	Popup opens → inputs: multiline paste box, dropdown Banker / Bank (populated from alias map).
B	Click “Parse” → shows spinner → AI returns table below.
C	Results Table: each row = 1 Airtable record; columns: checkbox, current values, proposed new values (highlight diffs).
D	Inline editable cells (type-aware: number %, currency, select).
E	Footer buttons: Commit, Discard. Commit disabled until ≥1 checkbox ticked.
F	Post-commit toast + link “View history”.
4.4 Data Updates & Versioning
On commit, extension builds an Airtable PATCH batch per selected record.
Writes to table; on success:
a. Pushes full pre-change JSON snapshot of table to chrome.storage.local (indexed by ISO timestamp).
b. Same snapshot optionally POSTed to an n8n hook for off-browser backup (S3/GDrive).
c. Adds a row to ChangeHistory table in Airtable: timestamp, modifiedRecordIds, diff summary, jsonBlobURL (if uploaded).
History UI inside extension lists change sets with “Revert” button. Revert re-PATCHes original values.
4.5 Backups
• Config flag: “Upload backup to n8n webhook URL”. If set, extension
fetch(POST)
s snapshot JSON; n8n can push to cloud storage.

Non-Functional Requirements
Category	Requirement
Performance	Parse & render ≤50 extracted packages in <3 s (network excluded).
Offline handling	If Airtable API fails, show error; allow export of diff JSON for later replay.
Security	PAT only in chrome.storage.sync (encrypted); no multi-user yet.
Browser support	Chrome ≥115 (Manifest V3).
Logging	Console + optional n8n “logs” endpoint.

Data Model / Field Mapping
Airtable Field	Type	WhatsApp Token Examples
bankName	single-select	“DBS”, “D*****S”
packageName	text	“Yr 1-3: 1.98 % Fixed” (auto-compose)
lockInPeriod	number	“lock-in 3 years” → 3
minLoanAmount	currency	“Min $2 mil” → 2000000
year1Interest … year5Interest	number	parse “Yr 1-3: 1.98%” → 1.98
year1InterestType …	single-select	“Fixed” / “3M Sora + X%”
thereafterInterest + type	number/select	“TA: 3M Sora + 1%”
remarks	long text	“1x free conversion after lock-in”
additionalInfo	text	e.g., waiver notes
Alias map (stored JSON):

json
{
"DBS": ["DBS", "DS"],
"UOB": ["UOB", "UB"],
...
}
7. Technical Architecture
Chrome Extension (MV3)
├── UI (React + Tailwind)
│   ├─ Popup.html              <-- main flow
│   └─ History.html            <-- change log
├── Content scripts (none)
├── Background service worker
│   ├─ AIParser.ts             <-- prompt & call LLM
│   ├─ AirtableClient.ts       <-- rate-limited REST wrapper
│   ├─ BackupManager.ts        <-- snapshot & n8n upload
│   └─ HistoryStore.ts         <-- local change log
└── manifest.json
LLM calls happen from service worker to avoid CORS issues; UI communicates via chrome.runtime.sendMessage.

Integration with n8n (Optional MVP+) Webhook node receives {timestamp, baseSnapshot} JSON. n8n branches: upload to S3, email daily digest. Provide webhook URL in extension settings.
MVP Scope vs. Future Feature MVP Future Paste → AI parse → suggest rows ✅ — Inline edit & batch commit ✅ — Local snapshot & revert ✅ — n8n webhook backup ✅ (basic) OAuth-signed, multi-destinations Multi-user auth & role — 🔜 Model fine-tuning per banker style — 🔜 Auto-pull WhatsApp Web messages — (manual copy) Poll WA via content script
Milestones & Deliverables Week Deliverable 0.5 Confirm PRD, finalize Airtable API key handling 1 Scaffold extension, React popup, PAT settings page 2 AI parsing prototype (LLM prompt, alias map) 2.5 Airtable update & rollback pipeline 3 Polish UI, backup to n8n, QA, zip for Chrome Web Store (unlisted)
Acceptance Criteria (MVP) After pasting provided DBS sample, AI surfaces ≥80 % correct package matches. User can change year1Interest inline, commit, and see the modified row in Airtable within 5 s. “History” shows the change set with diff. Clicking “Revert” restores original Airtable values. A JSON snapshot file appears in specified n8n storage location after commit. No extension errors in Chrome console during normal flow. Add-On to Section 4 (Functional Requirements)
4.6 Base-Rate (SORA) Utilities
A. Manual bulk update
• Popup menu item “Update Base Rates”.
• Inputs:
– Rate Type dropdown: 3-Month SORA, 1-Month SORA (extensible).
– New Value (number, %).
• On confirm, extension will:

Query Airtable for all records where yearXInterestType (any year or thereafterInterestType) equals the chosen rate type.
PATCH those fields’ numeric values by recalculating fullRate = base + spread (spread stays).
Log a single Change-Set snapshot (same rollback mechanics).
B. Future automatic update
• Background worker (service worker alarm) fires daily at 09:05 SG time.
• Calls lightweight scraper / API wrapper that gets latest SORA data from MAS website (e.g. CSV at https://eservices.mas.gov.sg/statistics/dir/DIRFM) or via an n8n workflow.
• On success, executes the same bulk-update routine as above.
• Failure triggers notification toast and logs.

Data fields involved
• year1Interest … year5Interest and thereafterInterest
• Companion …InterestType must stay as 3M SORA / 1M SORA to qualify for bulk change.
• Spread is implicit: spread = fullRate – baseRate. When base changes, fullRate updates; spread stays.

UI considerations
• Add a small “Base Rates” tab next to History.
• Show current stored SORA values (scanned from table) for quick reference.

Security / Performance
• Bulk PATCH in chunks of 10 records per Airtable API limit.
• Snapshot size may be large—stream upload to n8n if >5 MB.