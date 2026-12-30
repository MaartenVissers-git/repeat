# Repeat

A personal learning app: pick a topic, learn a few new things a day, and review them just before you would forget (spaced repetition). First topic: the 67 gemeenten of the province of Antwerp, on the map, with their arrondissement, deelgemeenten and a weetje. Runs on the iPhone as an installable web app, offline, in Dutch.

## Features

- **Leren** (daily session): new gemeenten are introduced, then asked; reviews are scheduled with FSRS; wrong answers come back in the same session.
- **Kaartquiz**: tap the gemeente on the map (pinch to zoom; small gemeenten are forgiving).
- **Snelle quiz**: multiple choice on location, arrondissement, weetjes and deelgemeenten.
- **Verkennen**: zoomable map with names, info per gemeente, searchable list (also by deelgemeente).
- Streak, daily goal, progress map, dark mode, backup/restore, "Kopieer debug-info".

## Tech stack

| Concern               | Choice                                                        |
| --------------------- | ------------------------------------------------------------- |
| App                   | React 19 + TypeScript, Vite                                   |
| Installable / offline | vite-plugin-pwa (Workbox), GitHub Pages                       |
| Routing               | React Router (hash URLs)                                      |
| State                 | Zustand (settings persisted; progress via a repository)       |
| Schemas               | zod (packs, stored progress, backups)                         |
| Spaced repetition     | ts-fsrs, wrapped in `src/domain/srs.ts`                       |
| Text                  | i18next (`src/i18n/locales/nl.json`)                          |
| Map data              | Digitaal Vlaanderen VRBG2025, simplified with mapshaper       |
| Quality               | oxlint, Prettier, Vitest, husky + lint-staged, GitHub Actions |

## Getting started

**One click:** double-click `start.cmd`. The first time it installs everything; then it starts the app and opens it in your browser.

In a terminal:

```powershell
pnpm install
pnpm dev
```

## On your iPhone

**Quick try, same Wi-Fi as the PC:** start the app with `start.cmd`. The window shows a line `Network: http://192.168.x.x:5173/`. Open that address in Safari on the iPhone. (The first time, Windows may ask to allow Node.js on private networks: allow it.) Offline mode does not work on this route, it needs the hosted version.

**For daily use (hosted):** once the repo is on GitHub, every push to `main` publishes the app to `https://<account>.github.io/repeat/`.

1. Open that address in **Safari** on the iPhone.
2. Tap **Deel** (the square with the arrow) → **Zet op beginscherm** → **Voeg toe**.
3. Open Repeat from the home screen icon. It now works offline and updates itself after each push (never in the middle of a session).

Your progress lives on the phone only. Make a backup now and then: Instellingen → **Back-up maken** (save it in Bestanden).

One-time GitHub setup: repo → Settings → Pages → Source: **GitHub Actions**.

## Scripts

| Command        | What it does                                                           |
| -------------- | ---------------------------------------------------------------------- |
| `pnpm dev`     | Start the app (also on your Wi-Fi network)                             |
| `pnpm check`   | Lint, typecheck, format check, tests. Run before calling anything done |
| `pnpm build`   | Production build in `dist/`                                            |
| `pnpm preview` | Serve the production build                                             |
| `pnpm content` | Rebuild the gemeenten pack from `data/`                                |
| `pnpm icons`   | Regenerate the app icons from `public/icon.svg`                        |
| `pnpm format`  | Format all files                                                       |

## Project structure

```
src/
  app/          routes
  features/     screens: home, topic, session, explore, settings, packs (loading)
  components/   ui/ (Button, Screen, Progress, Icon), map/ (MapView + geometry), state views
  domain/       pure logic: packs, cards, questions, spaced repetition, sessions, progress (+ tests)
  data/         repositories: packs (bundled JSON), progress (on device)
  services/     logger, diagnostics, updates, analytics (no-op)
  store/        Zustand stores: progress, settings
  theme/        design tokens (light + dark) and global CSS
  i18n/         i18next setup + locales/nl.json
  config/       app.json (name, ids, colours), env.ts
  content/      generated packs (do not edit by hand)
data/           source data for packs (raw downloads + hand-curated JSON)
scripts/        content build scripts
docs/           PRODUCT.md, ROADMAP.md, decisions/
```

## Content

The gemeenten pack is generated: `pnpm content` reads `data/` and writes `src/content/packs/gemeentes-antwerpen.json`. It checks that all 67 gemeenten are there and that the number of deelgemeenten matches the source.

- Fix a weetje or a deelgemeente: edit `data/gemeentes-antwerpen.curated.json`, run `pnpm content`.
- A new topic: add source data and a build script, register the pack in `src/data/packRepository.ts`. See `docs/decisions/0002-packs-and-cards.md`.

Sources: borders © Digitaal Vlaanderen (VRBG2025, Modellicentie Gratis Hergebruik); inhabitants and area from Wikipedia, "Tabel van Belgische gemeenten" (CC BY-SA 4.0); weetjes hand-written.

## Een taal toevoegen

1. Copy `src/i18n/locales/nl.json` to e.g. `en.json` and translate the values (keep the keys).
2. Import it in `src/i18n/index.ts` and add it to `resources`.
3. The phone's language picks it automatically.

## Renaming the app

Change `src/config/app.json` (name, colours) and the title tags in `index.html`. Do **not** change `id` or `storagePrefix` once the app is in use: they tie the installed app and its saved progress together.

## Production checklist

See `docs/ROADMAP.md` ("Before sharing with others").
