# Tasks for Mortgage Package Updater PRD

## Relevant Files

- `package.json` – Project configuration with Vite, React, TypeScript, and Tailwind dependencies.
- `vite.config.ts` – Vite configuration file for build and development.
- `tsconfig.json` – TypeScript configuration for the project.
- `tailwind.config.js` – Tailwind CSS configuration file with content paths.
- `postcss.config.js` – PostCSS configuration for Tailwind CSS processing.
- `src/index.css` – Main CSS file with Tailwind directives.
- `src/App.tsx` – Main React component for popup UI with settings integration.
- `src/components/Settings.tsx` – Settings component for PAT, webhook URL, and configuration.
- `src/background/serviceWorker.ts` – Chrome extension service worker with AI parsing integration.
- `src/ai/AIParser.ts` – AI parsing module supporting OpenAI and HuggingFace APIs with mock mode.
- `src/utils/types.ts` – Comprehensive TypeScript types and Zod schemas for mortgage package data.
- `manifest.json` – Chrome extension manifest (MV3) with proper permissions and service worker config.
- `src/popup/History.tsx` – React component for change-log/history tab.
- `src/popup/BaseRates.tsx` – UI for manual base-rate bulk update.
- `src/baseRate/BaseRateUpdater.ts` – Logic for querying & updating rates across records.
- `src/utils/types.ts` – Shared TypeScript types & Zod schemas.
- `src/logging/logger.ts` – Lightweight console & n8n logger.
- `tests/baseRate/BaseRateUpdater.test.ts` – Unit tests for base-rate logic.
- `src/background/serviceWorker.ts` – MV3 background service worker entry.
- `src/ai/AIParser.ts` – Handles prompt construction and LLM calls.
- `src/airtable/AirtableClient.ts` – Airtable REST API wrapper with rate-limiting.
- `src/backup/BackupManager.ts` – Creates JSON snapshots and posts to n8n webhook.
- `src/history/HistoryStore.ts` – Stores and retrieves change-set metadata in `chrome.storage.local`.
- `src/utils/aliasMap.ts` – Static JSON/TS map of bank aliases.
- `tests/ai/AIParser.test.ts` – Unit tests for parsing logic.
- `tests/airtable/AirtableClient.test.ts` – Unit tests for Airtable wrapper.

### Notes

- Place unit tests under a parallel `tests/` directory using the same path structure.
- Run all tests with `npx jest`.
- Use `npm run lint` (ESLint + Prettier) to ensure code quality.
- Performance target: parse & render ≤50 packages in <3 s (network excluded).
- Tailwind config lives in `tailwind.config.js` at project root.

## Tasks

Below tasks now fully cover functional & non-functional requirements described in the PRD, including base-rate utilities, security, performance, QA and release.

- [x] 1.0 Set up Chrome extension scaffold (Manifest V3, React + Tailwind, basic popup)
  - [x] 1.1 Initialise project with Vite + React + TypeScript.
  - [x] 1.2 Add Tailwind CSS and configure `tailwind.config.js`.
  - [x] 1.3 Create `manifest.json` with required permissions (`storage`, `activeTab`, `scripting`).
  - [x] 1.4 Create basic popup UI (`App.tsx`) showing a textarea, banker dropdown, and Parse button.
  - [x] 1.5 Configure `serviceWorker.ts` build target and ensure background script loads.
  - [x] 1.6 Add webpack/Vite build and `npm run build` script producing `/dist` zip.
  - [x] 1.7 Create settings/configuration UI for PAT, webhook URL, and other options.

- [ ] 2.0 Develop AI parsing & package-matching module (service worker)
  - [x] 2.1 Implement `AIParser.ts` that accepts pasted WhatsApp text and selected banker alias.
  - [ ] 2.2 Design prompt and integrate with chosen LLM endpoint (OpenAI fetch or HF Inference API).
  - [ ] 2.3 Parse LLM JSON response and validate schema with Zod.
  - [ ] 2.4 Implement string-similarity matching against Airtable records (alias + lock-in, min loan, etc.).
  - [ ] 2.5 Write unit tests covering extraction and matching accuracy.
  - [ ] 2.6 Implement comprehensive field validation for all PRD-specified data types (bankName, packageName, lockInPeriod, minLoanAmount, year1Interest...year5Interest, etc.).
  - [ ] 2.7 Create/manage alias map with UI for updates and dynamic banker selection.

- [ ] 3.0 Implement Airtable API integration and data update/versioning pipeline
  - [ ] 3.1 Create `AirtableClient.ts` with GET, PATCH, and batch helpers (chunk 10 records).
  - [ ] 3.2 Securely store/read Airtable PAT in `chrome.storage.sync` with encryption.
  - [ ] 3.3 Build function to generate PATCH payloads from edited rows.
  - [ ] 3.4 On commit success, trigger snapshot flow via `BackupManager`.
  - [ ] 3.5 Add retry and error toast handling for API failures.
  - [ ] 3.6 Add offline export functionality for diff JSON when API fails (for later replay).
  - [ ] 3.7 Ensure ChangeHistory table exists with proper schema or create it programmatically.

- [ ] 4.0 Build user interface flows (parse screen, results table with inline edit, commit/revert, history tab)
  - [ ] 4.1 Create results table component with diff highlighting and checkboxes.
  - [ ] 4.2 Implement type-aware inline editing (numbers, currency, select options).
  - [ ] 4.3 Disable Commit button until ≥1 checkbox ticked; wire up commit action.
  - [ ] 4.4 Show toast on commit success with link to History tab.
  - [ ] 4.5 Build History UI listing change-sets with Revert buttons.
  - [ ] 4.6 Implement Revert logic to re-PATCH original values.
  - [ ] 4.7 Add export functionality for full Airtable backups (User Story U7).

- [ ] 5.0 Implement backups and history logging (n8n webhook, snapshots)
  - [ ] 5.1 Implement `BackupManager.ts` to save pre-commit snapshot JSON to `chrome.storage.local`.
  - [ ] 5.2 If webhook URL is set, POST snapshot to n8n endpoint (stream if >5 MB).
  - [ ] 5.3 Store change-set metadata via `HistoryStore` and in Airtable `ChangeHistory` table.
  - [ ] 5.4 Implement stream upload for large snapshots (>5MB) to n8n webhook.
  - [ ] 5.5 Add comprehensive backup validation and recovery mechanisms.

- [ ] 6.0 Base-Rate (SORA) utilities
  - [ ] 6.1 Build "Update Base Rates" popup (`BaseRates.tsx`) with rate-type dropdown & value input.
  - [ ] 6.2 Implement `BaseRateUpdater.ts` to query affected records and recalc `fullRate = base + spread`.
  - [ ] 6.3 Chunk PATCH calls via `AirtableClient` (≤10 records per request).
  - [ ] 6.4 Log change-set snapshot & toast success/error.
  - [ ] 6.5 Scaffold background alarm for daily auto-update (disabled behind feature flag).
  - [ ] 6.6 Complete daily auto-update with MAS website integration (09:05 SG time) and proper timezone handling.
  - [ ] 6.7 Add UI to show current stored SORA values (scanned from table) for quick reference.

- [ ] 7.0 Security, performance & logging
  - [ ] 7.1 Encrypt Airtable PAT in `chrome.storage.sync` using Web Crypto.
  - [ ] 7.2 Add global error boundary in React popup and graceful offline handling.
  - [ ] 7.3 Implement rate-limiting in `AirtableClient` and LLM fetch wrapper.
  - [ ] 7.4 Add lightweight logger sending optional POST to n8n `/logs` endpoint.
  - [ ] 7.5 Benchmark parsing & rendering ≤50 packages; optimise virtualisation if needed.
  - [ ] 7.6 Implement enhanced error handling with specific retry logic for different failure scenarios.
  - [ ] 7.7 Add data model validation layer to ensure field type consistency across all operations.

- [ ] 8.0 QA, testing & CI
  - [ ] 8.1 Configure Jest + React Testing Library; ensure ≥80 % coverage.
  - [ ] 8.2 Add E2E tests with Playwright covering parse-edit-commit flow.
  - [ ] 8.3 Set up GitHub Actions workflow for lint, test, build.
  - [ ] 8.4 Manual QA checklist based on PRD acceptance criteria; record results.

- [ ] 9.0 Packaging & release
  - [ ] 9.1 Generate production build zip (`npm run build:prod`) for Chrome Web Store (unlisted).
  - [ ] 9.2 Draft Web Store listing description & screenshots.
  - [ ] 9.3 Version tagging & changelog generation.
  - [ ] 9.4 Post-deployment smoke test on Chrome ≥115.

