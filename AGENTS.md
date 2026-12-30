Repeat: a personal spaced-repetition learning app, installable web app (PWA) for iPhone, UI in Dutch. Topics are data packs; the first is the 67 gemeenten of the province of Antwerp.

## Read before coding

- Vite 8, React 19, TypeScript 7 (native compiler), oxlint (not ESLint), React Router 8, Zustand 5, zod 4, ts-fsrs 6, vite-plugin-pwa 2. Check the current docs for these versions rather than relying on memory.
- oxlint's React rules are strict: no `new Date()` during render (use `useNow()`), no synchronous `setState` in effects (derive state or adjust during render).
- An effect must return nothing or a cleanup function. `window.scrollTo` returns a promise in newer browsers: wrap it in braces.
- In Git Bash, env vars that look like paths are rewritten (`BASE_PATH=/repeat/` becomes `C:/Program Files/Git/repeat/`). Use `MSYS2_ENV_CONV_EXCL=BASE_PATH` or PowerShell.

## Commands

- `pnpm install`, `pnpm dev` (or double-click `start.cmd`)
- `pnpm check`: lint + typecheck + format check + tests. **Run before saying something is done.**
- `pnpm build`, `pnpm preview`
- `pnpm content`: regenerate packs from `data/`
- Phone: `pnpm dev` exposes the app on the LAN; hosted on GitHub Pages via `.github/workflows/deploy.yml`.

## Architecture rules

- `src/domain` is pure TypeScript: no React, storage, services or content imports (enforced by oxlint `no-restricted-imports`). Business rules and their tests live there.
- Screens (`src/features/*`) read stores and call domain functions. Storage only through `src/data/*Repository.ts`.
- Every user-facing string goes through i18next (`src/i18n/locales/nl.json`), including aria-labels and errors. Numbers via `Intl.NumberFormat`.
- Styling: CSS modules reading tokens from `src/theme/tokens.css`. No hard-coded colours in components.
- `src/content/packs/*.json` is generated: edit `data/` and run `pnpm content`.
- Stored data is versioned (`PROGRESS_SCHEMA_VERSION`); add a migration in `progressRepository.ts` when it changes. Never change card id formats or `storagePrefix` without a migration: progress is keyed by them.
- The PWA updates only when no session is running (`src/services/updates.ts`).

## Conventions

- Add a screen: a folder in `src/features/`, a route in `src/app/App.tsx`, strings in `nl.json`.
- Add a pack: source data in `data/`, a build script in `scripts/content/`, register it in `src/data/packRepository.ts`, add a content test in `src/content/__tests__/`.
- Add a question type: a card kind in `src/domain/pack.ts`, generation in `cards.ts`, a question in `questions.ts`, rendering in `features/session/QuestionView.tsx`, tests.
- Commits: small, imperative subject lines; commit at every working milestone.
