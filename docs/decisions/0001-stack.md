# 0001. Installable web app (PWA) with Vite, React and TypeScript

Date: 2026-12-30 · Status: accepted

## Context

The app is for personal use on an iPhone first, maybe for others later. There is no Mac, so no native iOS builds on this machine, and an App Store release needs a paid developer account. Daily use must not depend on the PC being on.

## Decision

A PWA: Vite + React 19 + TypeScript, `vite-plugin-pwa` (Workbox) for offline use and updates, React Router (hash URLs), Zustand for state, zod for validating content and stored data, i18next for text, ts-fsrs for spaced repetition, hosted on GitHub Pages and installed via "Zet op beginscherm".

## Why

- Works on the iPhone without a Mac, a store or a developer account; updates itself after every push.
- Offline after the first visit; data stays on the device.
- The map is SVG, which browsers draw natively; pinch-zoom with pointer events.
- Alternatives: Expo (React Native) gives a native app later, but on iPhone without a Mac daily use would run through Expo Go and the PC, or paid EAS builds. Blazor WASM would be familiar but heavier to load and less suited to a phone app. Native Swift needs a Mac.

## Consequences

- iOS can clear website data after weeks without use unless the app is installed; we ask for persistent storage and offer a backup.
- Push reminders on iOS need an installed PWA and a push service: later.
- If a store app is ever needed, the pure logic in `src/domain` and the packs can move to Expo; the UI would be rewritten.
