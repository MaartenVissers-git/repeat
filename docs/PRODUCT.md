# Repeat

## The idea

A personal app to learn and keep remembering things that are easy to forget: the gemeenten of a province, rivers, motorways, mountain ranges, IT concepts, famous people, art, films… One app, many topics ("packs"), with spaced repetition so you review just before you would forget.

## For whom

First: the owner, on their iPhone, a few minutes a day (on the go, on the couch). Later maybe other people.

## Success looks like

- A daily session takes 2–5 minutes and is started from the home-screen icon in under 5 seconds.
- After a few weeks all 67 gemeenten of the province of Antwerp can be pointed out on the map.
- Adding a new topic is a data change (a new pack), not a code change.

## Platforms

Installable web app (PWA) on iPhone via "Zet op beginscherm", works offline. Hosted on GitHub Pages. UI in Dutch; English can be added (one locale file).

## v1 scope

- In:
  - Topic pack "Gemeenten van de provincie Antwerpen" (67, borders 2025): location on the map, arrondissement, deelgemeenten (districten for Antwerpen), one fact each.
  - Spaced repetition (FSRS): daily session with reviews + new cards (default 10/day), new items introduced before they are asked, wrong answers come back in the same session.
  - Question types: name the highlighted gemeente (multiple choice), tap the gemeente on the map, arrondissement, fact → gemeente, deelgemeente → gemeente.
  - Practice modes without scheduling: Kaartquiz (tap on the map) and Snelle quiz (multiple choice).
  - Verkennen: zoomable map with names and info, and a searchable list.
  - Light game touches: daily streak, daily goal ring, small celebration at the end.
  - Settings: new per day, session size, which question types per topic, backup/restore, copy debug info.
- Explicitly later:
  - More packs (autosnelwegen, rivieren, gebergtes, IT, people, art, films).
  - Packs made by the user in the app.
  - Accounts and sync between devices; reminders/notifications.
  - English UI.

## Look and feel

Calm and minimal (warm paper background, one deep green accent, system font), with light game touches (streak flame, goal ring, gentle animations). Dark mode follows the phone.

## Decisions log

- 2026-12-30: Spaced repetition + map quiz + multiple choice as learning modes ("name them all" not now).
- 2026-12-30: Claude curates the packs in v1; user-made packs later.
- 2026-12-30: iPhone without a Mac → PWA on GitHub Pages (personal account), not a native app (ADR 0001).
- 2026-12-30: Dutch UI first. Name "Repeat".
- 2026-12-30: Gemeenten as of the 2025 fusions (67: Borsbeek is now a district of Antwerpen, Zwijndrecht moved to Oost-Vlaanderen).
