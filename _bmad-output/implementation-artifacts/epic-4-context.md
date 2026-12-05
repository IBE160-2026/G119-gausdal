# Epic 4 Context: Få anbefaling før kjøp

<!-- Compiled from planning artifacts. Edit freely. Regenerate with compile-epic-context if planning docs change. -->

## Goal

Before paying, the user types the store and amount and immediately sees which card to use to earn the most points, accounting for where each card is accepted. This replaces guesswork at the register with a quick, trustworthy answer, and works entirely without AI so it's always available mid-purchase.

## Stories

- Story 4.1: Anbefalingsmotor
- Story 4.2: Før kjøp-skjermen

## Requirements & Constraints

- Given a store, an amount, the user's cards, and active rates, the recommendation shows points per card and Trumf points, and recommends the card with the most points.
- Acceptance matters more than raw rate: Amex is accepted in all NorgesGruppen and Coop stores; everywhere else Mastercard Premium is recommended instead, with a clear reason shown ("accepted here" / "not accepted here, use Mastercard Premium").
- If the user only has one card, only that card is calculated and recommended.
- If Trumf isn't linked, or the store isn't one of the nine Trumf grocery stores, Trumf points are 0 and the reason is shown in plain text (not an error).
- The recommendation must work with no AI key present — it is pure rule-based calculation, never AI-dependent.
- Standard cross-cutting constraints also apply here: never overestimate points (round down when uncertain), Norwegian UI text and number format, accessibility floor (tap targets ≥48px, screen-reader roles/state, color never the only signal), and data stays scoped to the logged-in user.
- Full trade-off messaging for near-miss threshold goals (a card gives fewer points but gets the user closer to Companion Ticket) is explicitly out of scope for this epic — it's a separate, possibly-deferred story in Epic 7, and has no effect in v1 since Amex Elite already wins in all nine stores.

## Technical Decisions

- The recommendation logic lives in `src/domain/` as a pure function: no database, network, AI, or clock access — it takes store, amount, user's cards, and active rates as arguments and returns per-card and per-source point breakdowns plus the recommended card.
- It reuses the exact same rules engine used for purchase registration (card point rates, Trumf rate, rounding-down convention) rather than a separate calculation path, so recommendations and actual registered purchases never disagree.
- Rates and store acceptance data are read from the existing `Sats` and `Butikk` tables (set up in Epic 2) and passed into the domain function as arguments — no rate values live in `domain/`.
- Unit tests cover the recommendation function directly, independent of any UI, and must pass via `npm test` without keys or network.

## UX & Interaction Patterns

- "Før kjøp" is a dedicated tab (also reachable via a Hjem shortcut). As the user types amount and selects a store, both card recommendations update live — there is no "Calculate" button.
- The recommended card gets an "Anbefalt" badge plus a short explanation; both cards are always shown (if the user has both) with points per source and a total.
- When a store is outside the nine or Amex isn't accepted there, the explanation is shown in plain text rather than as an error state.
- Empty fields show a calm empty state, not a validation error.
- Screen readers announce the updated recommendation when it changes; the amount field opens a numeric keypad with comma as the decimal separator.
- Everything on this screen must work with no AI key configured.

## Cross-Story Dependencies

- Story 4.2 (the screen) depends on Story 4.1 (the engine) being in place first.
- Depends on Epic 2's `Sats` and `Butikk` data model and rounding/rate conventions (Story 2.1–2.3), including the store acceptance flag on `Butikk`.
- Epic 7 Story 7.5 later extends the recommendation card with trade-off text (FR-24) but is a separate, possibly-deferred story — not required to complete this epic.
