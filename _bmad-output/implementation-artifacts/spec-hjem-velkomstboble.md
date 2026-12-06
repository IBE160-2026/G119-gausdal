---
title: 'Velkomstboble på Hjem for førstegangsbrukere'
type: 'feature'
created: '2026-12-06'
status: 'done'
route: 'oneshot'
review_loop_iteration: 0
context: []
---

<frozen-after-approval reason="human-owned intent — do not modify unless human renegotiates">

## Intent

**Problem:** Anneli ba om en informasjonsboble på Hjem som vises "første gang man
logger på", spesifikt for at en sensor som logger inn med den delte testbrukeren skal
få en "første innlogging"-opplevelse -- en kort forklaring av hva appen er og hvor man
finner ting, ikke bare en haug med ferdigutfylte tall uten kontekst.

**Approach:** Ny, liten client-komponent `Velkomstboble` på Hjem (`(app)/page.tsx`),
vist øverst, under `<h1>Hjem</h1>`. Dismiss-tilstanden lagres i `localStorage`
(PER NETTLESER, ikke på kontoen/databasen) -- avgjørende siden testbrukeren er DELT
mellom Anneli og sensor: lagres dismiss på kontoen i databasen, ville Annelis egen
testing permanent fjernet bobla for sensoren også. `localStorage` gjør at hver sin
nettleser/maskin får sin egen "har jeg sett denne"-tilstand, uavhengig av hvem som er
logget inn på kontoen.

- Leser `localStorage` i en `useEffect` (ikke ved første rendring -- unngår et
  hydrerings-mismatch/"boble blinker og forsvinner" for en returnerende bruker).
  Starter alltid usynlig til sjekken er gjort.
- Innhold: kort, nøktern tekst (DESIGN.mds tone -- "ingen konfetti, ingen
  oppfordringer") om hva appen er og hvor man finner ting (Kjøp, Før kjøp, Meg),
  pluss at testdataene er oppdiktet.
- "Lukk"-knapp setter `localStorage`-flagget og fjerner bobla for godt (i DENNE
  nettleseren).

**Aldri:** ingen database-endring (ikke en `BrukerProfil`-kolonne) -- nettopp FORDI
kontoen er delt. Ikke en blokkerende modal -- en enkel, dismissbar informasjonsblokk,
samme forenklingsnivå som `Bekreftelsesark` (Story 2.6).

</frozen-after-approval>

## Implementation Notes

Implementert direkte (liten endring, ingen dispatch, ingen egen review-runde).

**Nye filer:** `src/app/components/velkomstboble.tsx`, `tests/velkomstboble.test.ts`.
**Endret:** `src/app/(app)/page.tsx` (rendrer `<Velkomstboble />` under `<h1>Hjem</h1>`),
`src/app/tema.css` (ny `.velkomstboble*`, gjenbruker `--farge-accent-soft`).

**Lint-avvik fra planen:** `react-hooks/set-state-in-effect`-regelen (samme som traff
Story 4.2s debounce-logikk) avviste en direkte `setState` i effekt-kroppen -- løst med
samme `setTimeout(..., 0)`-innpakning som der (gjør kallet asynkront, ingen merkbar
forsinkelse).

**Verifisering utført av meg:** `npm run lint`/`tsc --noEmit` 0 feil, `npm test`
247/247 (opp fra 246, 1 ny). Ny test beviser at SSR-utfallet ALLTID er tomt (ingen
"blink" for en returnerende bruker) -- selve `useEffect` kjører aldri under
`renderToStaticMarkup`, matcher faktisk ekte SSR-oppførsel (React kjører heller ikke
effekter server-side i produksjon). Docker-verifisering: logget inn, hentet Hjem over
ekte HTTP -- 200 OK, ingen krasj, og bekreftet at bobla IKKE finnes i den
server-renderte HTML-en (korrekt -- den vises først etter klientsidens
`localStorage`-sjekk). Selve vis-/lukk-interaksjonen (leser/skriver `localStorage`,
faktisk synlig/usynlig i en ekte DOM) kan IKKE verifiseres med curl eller
`renderToStaticMarkup` -- krever en ekte nettleser, samme kjente begrensning som
Story 4.2s debounce-logikk (ingen `@testing-library/react`/jsdom i prosjektet).
Annelis egen nettleser-bekreftelse er derfor spesielt viktig for akkurat denne
funksjonen.