# Repository Guidelines

## Project Structure & Module Organization
- `src/` contains the extension UI and logic: React components in `src/components/`, domain services under `src/services/`, AI orchestration in `src/ai/`, shared helpers in `src/utils/`, and unit specs in `src/__tests__/`.
- `public/` hosts static assets bundled into the popup; edit `public/config/messageExamples.json` via scripts to satisfy lint-staged hooks.
- `web/` mirrors the Vite entry for the standalone demo (`web/vite.config.ts`).
- `scripts/` stores TypeScript automation for dataset validation, fine-tuning, and bundle checks.
- Build outputs land in `dist/` (extension) and `dist-web/`; Jest coverage reports live in `coverage/` and should be regenerated instead of hand-edited.

## Build, Test, and Development Commands
- `npm run dev` serves the extension workspace at `http://localhost:5173`.
- `npm run dev:web` previews the standalone web demo.
- `npm run build` runs `tsc -b` then `vite build` for a production bundle.
- `npm run build:extension` prepares the extension and copies `manifest.json`; follow with `npm run build:prod` to zip for distribution.
- `npm run lint` enforces ESLint + TypeScript rules.
- Testing: `npm test`, `npm run test:watch`, `npm run test:coverage`, and `npm run test:ci` (serial execution for CI).

## Coding Style & Naming Conventions
- TypeScript + React function components; use PascalCase filenames for components, camelCase utilities, and SCREAMING_CASE constants under `src/constants/`.
- Prettier governs formatting (`tabWidth: 2`, `singleQuote: true`, `semi: true`, `trailingComma: "es5"`); never bypass the formatter.
- ESLint (`eslint.config.js`) extends recommended JS, TypeScript, React Hooks, and Vite refresh rules; treat warnings as blockers.
- Isolate async side effects in `src/services/` and call them from hooks to keep components declarative.

## Testing Guidelines
- Jest with `@testing-library/react` is preconfigured via `src/setupTests.ts`.
- Place specs in `src/__tests__/ComponentName.test.tsx`; name files after the subject under test.
- Prefer interaction-focused assertions; snapshots only for stable UI shells.
- Target >=80% branch coverage with `npm run test:coverage`; document exceptions in PRs.

## Commit & Pull Request Guidelines
- History is greenfield; use Conventional Commits (`feat:`, `fix:`, `chore:`) to enable changelog automation.
- Before pushing, ensure `npm run lint` and `npm test` pass and that your branch is rebased on `main`.
- PRs should include a concise summary, screenshots or GIFs for UI changes, linked issue or task IDs, and evidence of test or coverage results.
