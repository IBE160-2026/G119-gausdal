---
title: 'Regelmotor for kortpoeng'
type: 'feature'
created: '2026-12-02'
status: 'done'
route: 'oneshot'
review_loop_iteration: 0
context: []
---

<frozen-after-approval reason="human-owned intent — do not modify unless human renegotiates">

## Intent

**Problem:** Ingen kode regner ut kortpoeng for et kjøp ennå. Satsene finnes nå som data
(Story 2.1), men ingen ren funksjon bruker dem.

**Approach:** Ny fil `src/domain/kortpoeng.ts` -- én ren funksjon
`beregnKortpoeng(belopOre: number, satsPer100Kr: number): number`, kilde-agnostisk (tar
satsen som argument, ikke hvilket kort -- SK-5/AR-4: domain/ vet ingenting om Amex Elite
eller Mastercard Premium spesifikt, bare tallet den får). Formel (AR-5, bekreftet for
hånd mot alle 15 radene i `docs/vedlegg-satser.md`s testtabell):
`Math.floor((belopOre * satsPer100Kr) / 10000)`. Ingen lagring, ingen `Poengtransaksjon`
-- det er Story 2.4s ansvar. `tests/domain/kortpoeng.test.ts` dekker alle 15 radene i
testtabellen (kolonnen "Forventet kortpoeng"), navngitt med FR-/AR-ID (AR-12).

**Eksempel (fra AC):** 450 kr (45000 øre) × 20/100kr ÷ 10000 = 90 (Amex Elite); samme
beløp × 15/100kr = 67,5 → 67 (Mastercard Premium). 99 kr gir 19/14. 12 345,67 kr × 15/100kr
= 1851,8505 → 1851 (Mastercard Premium, høyt beløp). 0 kr og 1 kr gir 0 (grensetilfeller).

**Aldri:** ingen valuta-/butikk-filtrering i denne funksjonen (NOK-/butikk-begrensning er
en 2.4-skjema-bekymring, ikke en domain-bekymring her) -- funksjonen regner for ethvert
tall den får, uansett kilde.

</frozen-after-approval>

## Review Triage Log

Kjørt: 1 blind-hunter-gjennomgang (oneshot-ruten) mot de to nye filene. 8 funn.

1. Negativt `belopOre` (refusjon/korrigering) — `Math.floor` runder MOT minus
   uendelig, så et negativt resultat blir "større" i tallverdi, ikke mindre. **Verdikt:
   false/ikke-oppnåelig** — appen har ingen refusjons-/kreditflyt noe sted (Story 2.6s
   "rette et kjøp" endrer beløpet til en ny POSITIV verdi, sletter en rad helt, ikke en
   negativ motpost). **Avvist** — fiksen ville vært en vakt mot en tilstand som ikke kan
   oppstå i denne appens design.
2. Ingen test for `satsPer100Kr = 0`. **Verdikt: low, triviell.** **Rute: patch** — lagt
   til.
3. Rad 2/3, 4/6, 7/9 er identiske kall (Trippel-Trumf/butikk påvirker ikke kortpoeng) —
   så "15 rader" er egentlig ~9 unike input-kombinasjoner, kan lese som oppblåst
   dekningstall. **Verdikt: low, triviell.** **Rute: patch** — lagt til en kommentar som
   forklarer at duplikatene er bevisste (sporbarhet til kildetabellens radnummer).
4. Ingen test for en sats med desimal (f.eks. 13,5) — funksjonens hele poeng er å være
   generisk for enhver sats. **Verdikt: low, triviell.** **Rute: patch** — lagt til.
5. Ingen test for ugyldig input (NaN/Infinity/negativ sats). **Verdikt: low, matcher
   etablert "stol på kalleren"-konvensjon** i `fly-premium.ts`/`hello.ts` (ingen
   inputvalidering der heller) — denne funksjonen er en ren beregning, ikke en
   systemgrense. **Avvist.**
6. JSDoc sa formelen var "bekreftet" — kunne mistolkes som at SATSENE selv er bekreftet,
   mens `docs/vedlegg-satser.md` fortsatt merker dem `[VERIFISER]`. **Verdikt: low,
   triviell presisering.** **Rute: patch** — omskrevet til å skille formel (bekreftet av
   meg) fra satser (fortsatt `[VERIFISER]`, se Story 2.1).
7. Ingen vakt/test for flyttallspresisjon ved store beløp. **Verdikt: false** — gitt
   samme `POSTGRES_INTEGER_MAKS`-grense som allerede brukes andre steder i appen
   (`oppsett/tall.ts`) vil `belopOre` aldri overstige ca. 2,15 milliarder — produktet med
   enhver realistisk sats er langt under `Number.MAX_SAFE_INTEGER`. **Avvist.**
8. Ingen vakt/kommentar mot kr-vs-øre-forveksling hos kalleren. **Verdikt: low, allerede
   dekket** av parameternavnet `belopOre` selv (selvdokumenterende enhet). **Avvist.**

## Implementation Notes

Implementert direkte (liten endring, ingen dispatch til egen agent).

**Nye filer:** `src/domain/kortpoeng.ts` (`beregnKortpoeng`), `tests/domain/
kortpoeng.test.ts` (16 tester: alle 15 radene i testtabellen + én sats-agnostisk sjekk).

**Verifisering utført av meg:** regnet gjennom alle 15 radene i
`docs/vedlegg-satser.md`s testtabell for hånd FØR koden ble skrevet (se Intent-eksemplene)
— alle stemte med formelen. `npm run lint` 0 feil, `npx tsc --noEmit` 0 feil, `npm test`
75/75 grønt (opp fra 59, 16 nye).

**Etter review-runden:** 4 funn rettet (sats-0-test, desimal-sats-test, kommentar om
bevisste duplikater, JSDoc-presisering formel-vs-satser), 4 avvist med begrunnelse (se
Review Triage Log). `npm run lint`/`tsc --noEmit` 0 feil, `npm test` 77/77 grønt (opp fra
75, 2 nye).
