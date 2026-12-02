# Regelmotor for Trumf-poeng

## 2026-12-02 kl. 22:01 — Anneli Gausdal

### Oppgave
Bygge Story 2.3 (`spec-2-3-regelmotor-for-trumf-poeng.md`): rene funksjoner i
`src/domain/` for Trumf-bonus (1 %/3 % på Trippel-Trumf-torsdag) og konvertering til
EuroBonus-poeng (13,5 per Trumf-krone), kilde-agnostisk (samme SK-5/AR-4-mønster som
Story 2.2s `kortpoeng.ts`). Fortsatte rett etter Story 2.2 på brukerens "ja fortsett".

### Plan
- Leste epics.mds AC for Story 2.3 + FR-12/FR-14.
- Regnet gjennom alle 15 radenes Trumf-kroner-/Trumf-poeng-kolonner i
  `docs/vedlegg-satser.md` for hånd, FØR koden ble skrevet, med tre separate formler
  (`erTorsdag`, Trumf-bonus-i-øre, Trumf-poeng-fra-kroner).
- Oneshot-ruten igjen (liten endring, ingen migrering): implementerte direkte, kjørte 1
  blind-hunter-gjennomgang, triagerte 8 funn selv, rettet 7, avviste 1.

### Resultat
**Ny fil:** `src/domain/trumf.ts` — `erTorsdag(dato)`, `beregnTrumfBonusOre(belopOre,
satsPer100Kr, erTrumfButikk)`, `beregnTrumfPoeng(trumfKronerOre, satsPoengPerKrone)`.
**Ny fil:** `tests/domain/trumf.test.ts`.

**Triage (8 funn fra blind-hunter):** 7 rettet (et dødt spec-sitat til en
ikke-eksisterende Boundaries-seksjon rettet til Intent; en for sterk "uavhengig av
tidssone"-påstand i `erTorsdag`s kommentar omskrevet til den faktiske garantien
— containeren kjører UTC, bekreftet tidligere i sesjonen; 2 nye kilde-agnostiske tester
som matcher `kortpoeng.test.ts`s mønster; 1 ny test som kombinerer
`erTrumfButikk: false` med Trippel-Trumf-satsen; NFR-8/AD-5-sitater lagt til der de
manglet; 2 nye pipeline-tester som kjeder `beregnTrumfBonusOre`s resultat rett inn i
`beregnTrumfPoeng` for samme rad, for å fange en øre/kroner-forveksling i grensesnittet;
en presisering i `erTorsdag`s kommentar om at en torsdag er nødvendig, men ikke
tilstrekkelig for Trippel-Trumf). 1 avvist (negativt beløp/ugyldig dato — samme
"ingen refusjonsflyt i appens design"-resonnement som allerede avgjort for Story 2.2).

`npm run lint`/`tsc --noEmit` 0 feil, `npm test` 110/110 grønt (opp fra 105).

**Landet i 2 commits** på `claude/eager-carson-eldvjj`: de593cb (funksjonene + test),
6ef04fb (spec til `done`, triage-logg, sprint-status). Spec-filens `status: 'done'`.
`sprint-status.yaml` har `2-3-regelmotor-for-trumf-poeng` satt rett til `done` — ingen
brukervendt side å bekrefte (ren domenefunksjon).

### Åpne punkter
- Ingen nye. Ikke pushet til GitHub ennå (venter på eksplisitt forespørsel, som alltid).

Speiles i `issues.md`.
