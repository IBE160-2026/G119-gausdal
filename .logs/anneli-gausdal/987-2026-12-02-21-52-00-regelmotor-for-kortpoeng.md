# Regelmotor for kortpoeng

## 2026-12-02 kl. 21:52 — Anneli Gausdal

### Oppgave
Bygge Story 2.2 (`spec-2-2-regelmotor-for-kortpoeng.md`): en ren funksjon i
`src/domain/` som regner ut kortpoeng for et kjøp (beløp i øre × sats per 100 kr),
kilde-agnostisk (vet ingenting om Amex Elite/Mastercard Premium spesifikt — satsen er
data, ikke kode, per SK-5/AR-4/Story 2.1). Fortsatte rett etter Story 2.1 på brukerens
"ja fortsett".

### Plan
- Leste epics.mds AC for Story 2.2 + AR-2/AR-5/AR-12 + FR-13/NFR-3/NFR-8 i PRD-en.
- Regnet gjennom alle 15 radene i `docs/vedlegg-satser.md`s testtabell for hånd, FØR
  koden ble skrevet, for å bekrefte formelen (`Math.floor((belopOre * satsPer100Kr) /
  10000)`) selv.
- Ingen migrering/irreversibel handling, liten endring → "oneshot"-ruten (samme som Story
  1.8/2.1-sparsomme-biter), implementert direkte.
- Skrev `src/domain/kortpoeng.ts` + `tests/domain/kortpoeng.test.ts` (alle 15 rader + en
  sats-agnostisk sjekk), verifiserte selv, kjørte 1 blind-hunter-gjennomgang
  (oneshot-rutens eneste lag), triagerte 8 funn selv, rettet 4, avviste 4.

### Resultat
**Ny fil:** `src/domain/kortpoeng.ts` — `beregnKortpoeng(belopOre, satsPer100Kr): number`,
ren funksjon, ingen database/klokke (AR-2). **Ny fil:**
`tests/domain/kortpoeng.test.ts` — opprinnelig 16 tester, endte på 18 etter review.

**Triage (8 funn fra blind-hunter):** 4 rettet (test for `sats=0`, test for desimal-sats
som 13,5, kommentar om at tre radpar bevisst gir identiske kall/resultat — kortpoeng
bryr seg ikke om Trippel-Trumf/butikk, det er Story 2.3s jobb — og en JSDoc-presisering
som skiller "formelen er bekreftet" fra "satsene selv er fortsatt `[VERIFISER]`"), 4
avvist (negativt beløp — ingen refusjonsflyt finnes i appens design; ugyldig input
(NaN/Infinity) — matcher etablert "stol på kalleren"-konvensjon i `fly-premium.ts`;
flyttallspresisjon ved store beløp — ikke oppnåelig gitt den eksisterende
Postgres-øre-grensen brukt andre steder i appen; kr-vs-øre-forveksling — allerede dekket
av parameternavnet `belopOre` selv).

`npm run lint`/`tsc --noEmit` 0 feil, `npm test` 77/77 grønt (opp fra 75).

**Landet i 2 commits** på `claude/eager-carson-eldvjj`: e97e3b3 (funksjonen + test),
3781173 (spec til `done`, triage-logg, sprint-status). Spec-filens `status: 'done'`.
`sprint-status.yaml` har `2-2-regelmotor-for-kortpoeng` satt rett til `done` — ingen
brukervendt side å bekrefte (ren domenefunksjon, ikke koblet til noe UI før Story 2.4).

### Åpne punkter
- Ingen nye. Ikke pushet til GitHub ennå (venter på eksplisitt forespørsel, som alltid).

Speiles i `issues.md`.
