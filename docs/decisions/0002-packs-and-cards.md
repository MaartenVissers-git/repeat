# 0002. Topics as data packs; cards generated from card kinds

Date: 2026-12-30 · Status: accepted

## Context

The app must hold very different topics (gemeenten, rivers, IT concepts, films). Adding a topic should not need new screens.

## Decision

- A **pack** is a JSON file (schema in `src/domain/pack.ts`): items with a name, attributes, parts, a fact, optional stats, and optionally a map shape. It lists which **card kinds** apply.
- **Cards** are generated from items × card kinds (`src/domain/cards.ts`), with stable ids `packId/kind/itemId[/part]`. Progress is stored per card id, so packs can be updated without losing progress.
- **Questions** are built fresh from a card each time (`src/domain/questions.ts`), with distractors mostly from nearby items.
- Packs are produced by a script from source data (`scripts/content/*`), validated with zod and by tests.
- Spaced repetition: FSRS (ts-fsrs) behind `src/domain/srs.ts`. Multiple-choice and map answers are graded automatically: wrong = again, slow (>12 s) = hard, otherwise good.

## Why

A new topic is a new pack (and at most a new card kind), not new UI. Stable card ids keep progress through content fixes. Auto-grading keeps sessions fast on a phone.

## Consequences

- Renaming an item id or a part changes card ids: those cards start over. Item ids are NIS codes for gemeenten, which are stable.
- New topic shapes (lines for rivers/motorways, images for art) need small additions to the map model and a card kind.
