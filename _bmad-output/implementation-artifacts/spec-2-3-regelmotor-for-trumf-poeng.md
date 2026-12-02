---
title: 'Regelmotor for Trumf-poeng'
type: 'feature'
created: '2026-12-02'
status: 'done'
route: 'oneshot'
review_loop_iteration: 0
context: []
---

<frozen-after-approval reason="human-owned intent — do not modify unless human renegotiates">

## Intent

**Problem:** Ingen kode regner ut Trumf-bonus/-poeng for et kjøp ennå. Satsene finnes som
data (Story 2.1: `TRUMF_BONUS`=1, `TRUMF_BONUS_TRIPPEL`=3, `TRUMF_TIL_EUROBONUS`=13,5),
men ingen ren funksjon bruker dem.

**Approach:** Ny fil `src/domain/trumf.ts` med tre rene, kilde-agnostiske funksjoner
(samme SK-5/AR-4-mønster som `kortpoeng.ts` -- satsen er alltid et argument, ikke en
hardkodet verdi):
- `erTorsdag(dato: Date): boolean` -- FR-12, AC "spør om Trippel-Trumf-torsdag er mulig".
  Ren datokontroll (`dato.getDay() === 4`), ingen `Date.now()` (tar datoen som argument).
- `beregnTrumfBonusOre(belopOre: number, satsPer100Kr: number, erTrumfButikk: boolean):
  number` -- Trumf-bonus i øre (`Math.floor((belopOre * satsPer100Kr) / 100)`), 0 hvis
  `erTrumfButikk` er usann. Kalleren velger hvilken sats (1 eller 3) basert på
  `erTorsdag()` + avkrysning, og avgjør `erTrumfButikk` via et `Butikk`-oppslag --
  funksjonen selv trenger ikke "si hvorfor" den returnerer 0, siden kalleren allerede VET
  hvorfor den sendte `erTrumfButikk: false` (samme resonnement som Boundaries under).
- `beregnTrumfPoeng(trumfKronerOre: number, satsPoengPerKrone: number): number` --
  EuroBonus-poeng fra Trumf-kroner (`Math.floor((trumfKronerOre * satsPoengPerKrone) /
  100)`).

Alle tre formler er bekreftet for hånd mot alle 15 radene i `docs/vedlegg-satser.md`s
testtabell (Trumf-kroner- og Trumf-poeng-kolonnene) -- se eksempler under.

**Eksempler (fra AC):** 450 kr, vanlig -> 4,50 Trumf-kroner, 60 poeng (60,75 rundet ned).
450 kr, Trippel-Trumf -> 13,50 Trumf-kroner, 182 poeng (182,25 rundet ned). Butikk utenfor
de ni -> 0 Trumf-kroner (kortpoeng regnes likevel, uendret av dette). 12 345,67 kr ->
123,45 Trumf-kroner, 1666 poeng (1666,575 rundet ned).

**Aldri:** ingen hardkodet 1%/3%/13,5 inni funksjonene -- alt er argumenter (SK-5). Ingen
UI-tekst/forklaringsstreng returneres fra funksjonene -- det er en skjema-bekymring
(Story 2.4), ikke en domain-bekymring.

</frozen-after-approval>

## Review Triage Log

Kjørt: 1 blind-hunter-gjennomgang (oneshot-ruten) mot de to nye filene. 8 funn.

1. Kodekommentaren viste til "spec-2-3 Boundaries", men denne oneshot-spec-en har ingen
   egen Boundaries-seksjon (bare Intent + Implementation Notes). **Verdikt: low,
   triviell.** **Rute: patch** — endret referansen til "spec-2-3 Intent".
2. `erTorsdag`s kommentar hevdet å være "uavhengig av tidssonen" — ikke helt sant for en
   dato-only ISO-streng i en NEGATIV UTC-tidssone (kan rulle til forrige dag). **Verifisert
   selv:** containeren kjører UTC (bekreftet i en tidligere økt), så en dato-only streng
   parses som UTC midnatt = lokal midnatt der, ingen forskyvning i praksis. **Verdikt:
   low, påstanden var for sterk selv om den ikke er en reell bug i denne appens faktiske
   driftsmiljø.** **Rute: patch** — omskrevet til å beskrive den faktiske garantien
   (container kjører UTC) i stedet for en generell, ikke-sann påstand.
3. Ingen generisk/vilkårlig-sats-test for `beregnTrumfBonusOre`/`beregnTrumfPoeng`, i
   motsetning til `kortpoeng.test.ts` som har slike for å bevise SK-5/AR-4s
   "sats er bare data"-garanti. **Verdikt: low, triviell.** **Rute: patch** — lagt til én
   per funksjon.
4. Ingen test kombinerer `erTrumfButikk: false` med Trippel-Trumf-satsen (3) — alle
   "false"-radene brukte bare vanlig-satsen (1). **Verdikt: low, triviell.** **Rute:
   patch** — lagt til.
5. Ingen test for negativt beløp/sats eller en ugyldig `Date` (`NaN` fra `getDay()`).
   **Verdikt: false/ikke-oppnåelig** — samme resonnement som ble avgjort for Story 2.2s
   `kortpoeng.ts` i denne sesjonen: ingen refusjons-/kreditflyt finnes i appens design, og
   en ugyldig `Date` ville bety en feil allerede skjedde oppstrøms (matcher etablert
   "stol på kalleren"-konvensjon). **Avvist.**
6. `trumf.ts`/`trumf.test.ts` manglet NFR-8/AD-5-sitater som `kortpoeng.ts`/
   `kortpoeng.test.ts` har for akkurat samme avrundings-/øre-konvensjon. **Verdikt: low,
   triviell.** **Rute: patch** — lagt til.
7. Ingen test kjeder `beregnTrumfBonusOre`s resultat rett inn i `beregnTrumfPoeng` for
   samme rad — bare uavhengige, hardkodede mellomverdier, så en øre/kroner-forveksling i
   grensesnittet mellom de to funksjonene ville ikke blitt fanget. **Verdikt: medium,
   triviell fix.** **Rute: patch** — lagt til 2 pipeline-tester (rad 1 og rad 3).
8. `erTorsdag`s kommentar nevnte ikke at en torsdag alene er NØDVENDIG, men ikke
   TILSTREKKELIG for Trippel-Trumf (kommer bare ca. hver 3.–4. uke, ikke hver torsdag) —
   en leser av koden isolert kunne tro `erTorsdag()` alene styrer 3×-satsen. **Verdikt:
   low, triviell.** **Rute: patch** — lagt til i kommentaren.

## Implementation Notes

Implementert direkte (liten endring, ingen dispatch til egen agent).

**Nye filer:** `src/domain/trumf.ts` (`erTorsdag`, `beregnTrumfBonusOre`,
`beregnTrumfPoeng`), `tests/domain/trumf.test.ts` (28 tester: 3 for `erTorsdag`
inkl. en løkke over alle 7 ukedager, resten alle 15 radenes Trumf-kroner-/
Trumf-poeng-kolonner).

**Verifisering utført av meg:** regnet gjennom alle 15 radene for hånd FØR koden ble
skrevet (se Intent-eksemplene). `npm run lint` 0 feil, `npx tsc --noEmit` 0 feil, `npm
test` 105/105 grønt (opp fra 77, 28 nye). `erTorsdag`-testen bruker `T12:00:00Z`
(midt på dagen UTC) for å unngå dato-grense-feil — bekreftet maskinens tidssone er
Europe/Oslo (UTC+1/+2), så midt-på-dagen-UTC faller alltid på samme kalenderdag lokalt.

**Etter review-runden:** 7 funn rettet (dødt spec-sitat, mer presis
tidssone-kommentar, 2 nye kilde-agnostiske tester, 1 ny `erTrumfButikk: false` +
Trippel-sats-test, NFR-8/AD-5-sitater, 2 nye pipeline-tester), 1 avvist (ingen
refusjonsflyt i appens design). `npm run lint`/`tsc --noEmit` 0 feil, `npm test`
110/110 grønt (opp fra 105, 5 nye).
