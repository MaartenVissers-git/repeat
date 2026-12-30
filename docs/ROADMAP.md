# Roadmap

## Now: Phase 1, Gemeenten Antwerpen (MVP for own use)

Learn all gemeenten of the province of Antwerp on the iPhone, a few minutes a day.

Done when (tick these):

- [ ] The app starts with one click on the PC (`start.cmd`) and opens on the iPhone over Wi-Fi
- [ ] It is online on GitHub Pages and installed on the iPhone home screen
- [ ] A daily session works end to end: intro of new gemeenten, questions, retries, summary, streak
- [ ] Kaartquiz: tapping small gemeenten (Hove, Lint, Niel) works with zoom
- [ ] Progress survives closing the app; a backup can be made and restored
- [ ] The weetjes are checked and corrected where needed (`data/gemeentes-antwerpen.curated.json`)
- [x] `pnpm check` passes (lint, typecheck, format, tests)

## Next

- [ ] Second pack: autosnelwegen in België (map with lines: needs line shapes in the map model)
- [ ] Packs without a map: IT concepts, famous people (text/flashcard question type, `flashcard` card kind)
- [ ] Packs with images: famous art, films (image prompt; licensing per image)
- [ ] Home: one "Start today" button across all packs
- [ ] A gentle daily reminder (iOS supports web push for installed PWAs; needs a small push service)
- [ ] Statistics: per-gemeente history, hardest items

## Later

- [ ] Make your own packs in the app (list editor; import from CSV/text)
- [ ] Accounts and sync between devices (ProgressRepository has the seam; EU-hosted, e.g. Supabase EU)
- [ ] English UI (copy `nl.json` → `en.json`)
- [ ] Share with other people: privacy page, maybe a custom domain
- [ ] Native app via Expo if the App Store is ever wanted (domain code in `src/domain` is framework-free)

## Before sharing with others

Open items from the production checklist:

- [ ] Privacy note (no data leaves the device today; say so)
- [ ] Error reporting beyond the on-device log (e.g. Sentry, behind consent)
- [ ] Accessibility pass with VoiceOver; the map questions need a non-visual alternative or a clear "skip"
- [ ] Main branch protected, Dependabot on
- [ ] Code-split the main bundle (now ~490 KB, cached by the service worker)
- [ ] Check the hand-written facts against sources, add a source per fact
