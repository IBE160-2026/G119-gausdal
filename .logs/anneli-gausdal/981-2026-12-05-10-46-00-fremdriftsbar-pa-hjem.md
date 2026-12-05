# Fremdriftsbar på Hjem

## 2026-12-05 kl. 10:46 — Anneli Gausdal

### Oppgave
Implementere `_bmad-output/implementation-artifacts/spec-3-2-fremdriftsbar-pa-hjem.md`
(Story 3.2, siste i Epic 3): koble Story 3.1s nye regel (overførte vs. ventende
Trumf-poeng) inn i Hjem, slik at fremdriftsbaren (allerede bygget forward-kompatibel i
Story 1.6, men alltid vist med `ventende={0}`) viser ekte tall.

### Plan
- `(app)/page.tsx`: nytt Trumf-aggregat (`SUM(Poengtransaksjon.trumfKronerOre)` for
  kilde TRUMF), to `hentAktivSats`-oppslag (gjenbrukt fra `registrer-kjop/sats.ts`),
  kall til `beregnOverfortOgVentendeTrumfPoeng`. «Poeng nå» utvidet til å inkludere
  overførte Trumf-poeng.
- Ny Sats-rad `TRUMF_OVERFORINGSGRENSE` (200 Trumf-kroner = 20 000 øre) lagt til i
  `prisma/seed.ts`s `SATS_SEED` -- data, ikke kode (SK-5/AR-4), ingen migrering (samme
  tabell).
- `Hovedtallkort` fikk en ny `ventende`-prop, sendt videre til `Fremdriftsbar`
  (som allerede brukte den riktig, uendret fra Story 1.6).
- `tema.css`: bredde-overgang på de to segmentene, men BARE under
  `prefers-reduced-motion: no-preference` (UX-DR13 — gatet "på", ikke "av").
- Oneshot-ruten (liten, ren wiring, gjenbrukte allerede-bygde komponenter) — implementert
  direkte, én blind-hunter-gjennomgang.

### Resultat
**Kode:** se filene over. **Tester:** `tests/hjem-page.test.ts` fikk nye Trumf-relaterte
tester (inkl. en "ventende > 0"-test etter review), `tests/prisma-seed-data.test.ts`
oppdatert for den sjette sats-raden, ny `tests/hovedtallkort.test.ts` (isolert
prop-videresending).

**Egen verifisering (før review):** `npm run lint`/`tsc --noEmit` 0 feil, `npm test`
185/185. Egen Docker-verifisering mot EKTE Postgres (ikke bare mock-tester): seedet den
nye Sats-raden, opprettet en ekte testbruker med 150 Trumf-kroner startverdi + et kjøp
som la til 50 Trumf-kroner (200 totalt, nøyaktig én hel grense) — Hjem viste "4 700"
poeng og `aria-label="4 700 av 180 000 poeng"` (ingen "venter"-klausul, korrekt siden
ventende=0). Hevet til 250 Trumf-kroner (én grense + 50 ventende) — Hjem viste
`aria-label="4 700 av 180 000 poeng, 675 venter på overføring"`, eksakt samme
formuleringsmønster som AC-eksempelet ("62 400 av 180 000 poeng, 14 400 venter på
overføring"). Ryddet testbrukeren etterpå.

**1 blind-hunter-gjennomgang, 8 funn, alle selv verifisert:**
- **Patchet (5):** mangel på en FAKTISK automatisert test for "ventende > 0" (bare
  manuelt Docker-verifisert før — lagt til en ny test med samme tall som Docker-
  sjekken); "fail gracefully"-testen dekket bare "begge satser mangler", ikke "akkurat
  én" (koden har egen logikk for det — delt i to tester); grense-testen manglet en
  negativ "ingen venter-tekst"-sjekk; ingen isolert `Hovedtallkort`-test for selve
  prop-videresendingen; en 112-tegn-bred kodelinje.
- **Avvist (3):** ekstra DB-kall for brukere uten Trumf (matcher eksisterende
  "hent bredt"-mønster resten av Hjem allerede bruker); CSS-overgangen kan være uten
  synlig effekt i noen navigasjonsstier (ikke en funksjonsfeil — AC er oppfylt
  uansett); reseed-i-produksjon-gap (reelt, men ingen miljø er deployet ennå — utsatt
  til `deferred-work.md` for Epic 5).

`npm run lint`/`tsc --noEmit` 0 feil, `npm test` 189/189 grønt (opp fra 185, 4 nye).

**Landet i 2 commits** på `claude/eager-carson-eldvjj`: c0cd6eb (koblingen + tester),
3186c57 (spec til `done`, triage-logg, sprint-status, deferred-work). Spec-filens
`status: 'done'`. `sprint-status.yaml` har `3-2-fremdriftsbar-på-hjem` satt til
`review` (IKKE `done`) — dette er en synlig UI-endring på Hjem, ulikt Story 3.1s rene
domain-logikk, så Annelis egen nettleser-bekreftelse er fortsatt nødvendig.

Med denne historien er Epic 3 ("Se fremgang mot poengmålet") funksjonelt komplett.

### Åpne punkter
- Anneli bør selv bekrefte i en ekte nettleser: registrer nok kjøp (eller juster
  startverdiene i `/oppsett/mal`) til å se BÅDE et overført- og et ventende-segment på
  Hjems fremdriftsbar, og bekreft at tallene og "venter på overføring"-teksten ser
  riktige/forståelige ut. Sett `3-2-fremdriftsbar-på-hjem` til `done` i
  `sprint-status.yaml` når bekreftet.
- Reseed-i-produksjon-punktet er ført i `deferred-work.md` (ingen handling nødvendig nå
  — ingen miljø å påvirke før Epic 5).
- Ikke pushet til GitHub ennå (venter på eksplisitt forespørsel).
- Tidligere åpne punkter (Story 2.5/2.6s nettleser-bekreftelser) står fortsatt åpne, se
  `issues.md`.

Speiles i `issues.md`.
