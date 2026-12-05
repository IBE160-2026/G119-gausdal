---
title: 'Regel for overførte og ventende Trumf-poeng'
type: 'feature'
created: '2026-12-04'
status: 'done'
route: 'oneshot'
review_loop_iteration: 0
context: []
---

<frozen-after-approval reason="human-owned intent — do not modify unless human renegotiates">

## Intent

**Problem:** Ingen kode skiller mellom Trumf-poeng som faktisk er overført til EuroBonus
og poeng som bare venter på overføring (under 200 opptjente Trumf-kroner) -- uten dette
skillet (FR-17) kan Hjem/fremdriftsbaren (Story 3.2) vise et tall som later som målet er
nærmere enn det faktisk er.

**Approach:** Ny ren funksjon i `src/domain/trumf.ts` (samme fil som de tre eksisterende
Trumf-funksjonene fra Story 2.3 -- `erTorsdag`, `beregnTrumfBonusOre`,
`beregnTrumfPoeng`):

```
beregnOverfortOgVentendeTrumfPoeng(
  trumfKronerOpptjentOre: number,
  overforingsgrenseOre: number,
  satsPoengPerKrone: number,
  trumfKoblet: boolean,
): { overfortPoeng: number; ventendePoeng: number }
```

- `trumfKronerOpptjentOre`: TOTALT opptjente Trumf-kroner (startverdi pluss alle lagrede
  kjøps `Poengtransaksjon.trumfKronerOre`), i øre -- samme AD-5-konvensjon som
  `beregnTrumfPoeng`.
- `overforingsgrenseOre`: 200 Trumf-kroner = 20 000 øre i dagens data
  (`docs/verifiseringsliste.md` punkt 4), men ALDRI hardkodet inni funksjonen --
  samme SK-5/AR-4 "satser er data, ikke kode"-regel som `satsPer100Kr`/
  `satsPoengPerKrone` allerede følger i de tre eksisterende Trumf-funksjonene. Denne
  historien bygger bare funksjonen -- hvor 20 000 faktisk kommer fra ved kallet (en ny
  Sats-rad, en konstant et annet sted) er Story 3.2s ansvar.
- `trumfKoblet`: usann -> `{ overfortPoeng: 0, ventendePoeng: 0 }` uansett de andre
  argumentene (FR-5 -- Trumf-poeng skal ikke regnes med AT ALT når ikke koblet).
- Sann: antall HELE overføringsgrenser oppnådd regnes som overført
  (`Math.floor(trumfKronerOpptjentOre / overforingsgrenseOre) * overforingsgrenseOre`),
  resten under neste grense er ventende. Begge beløp konverteres til poeng med samme
  formel som `beregnTrumfPoeng` (`Math.floor(kroner * satsPoengPerKrone / 100)`), hver
  for seg, begge rundet NED (AR-5/NFR-8 -- aldri overestimer).

**Eksempler (fra AC):** 200 Trumf-kroner (20 000 øre), grense 20 000 øre, 13,5 poeng/krone
-> `{ overfortPoeng: 2700, ventendePoeng: 0 }`. 199,99 Trumf-kroner (19 999 øre) -> IKKE
nok for en hel grense -> `{ overfortPoeng: 0, ventendePoeng: 2699 }` (2699,865 rundet
ned). 400 Trumf-kroner (40 000 øre) -> to hele grenser -> `{ overfortPoeng: 5400,
ventendePoeng: 0 }`. 0 øre -> `{ overfortPoeng: 0, ventendePoeng: 0 }`.

**Aldri:** ingen database-/klokke-tilgang i funksjonen (AR-2); ingen hardkodet 200/13,5
inni funksjonen (SK-5); ingen visningstekst/"ca."-formatering returneres herfra -- det er
en UI-bekymring (Story 3.2), ikke en domain-bekymring. Denne historien kobler IKKE
funksjonen til Hjem/UI eller til ekte lagrede `Poengtransaksjon`-data -- bare den rene
funksjonen og dens enhetstester.

</frozen-after-approval>

## Implementation Notes

Implementert direkte (liten endring, ingen dispatch til egen agent).

**Endret:** `src/domain/trumf.ts` -- lagt til `beregnOverfortOgVentendeTrumfPoeng`
(gjenbruker `beregnTrumfPoeng` internt for begge delberegningene, i stedet for å
duplisere `Math.floor`-formelen). `tests/domain/trumf.test.ts` -- 7 nye tester
(`describe('beregnOverfortOgVentendeTrumfPoeng (FR-17)')`): alle fire AC-grensetilfellene
(0, 199,99, 200, 400 Trumf-kroner), ett "to hele grenser + rest"-tilfelle (439,99),
"ikke koblet"-regelen (FR-5), og én kilde-agnostisk test med en annen
grense/sats enn de faktiske dataene (SK-5/AR-4).

**Verifisering utført av meg:** regnet gjennom alle fire AC-grensetilfellene for hånd
før koden ble skrevet (se Intent-eksemplene). `npm run lint`/`tsc --noEmit` 0 feil,
`npm test` 180/180 grønt (opp fra 173, 7 nye).

**Etter review-runden:** 2 funn rettet (eksportert `OverfortOgVentendeTrumfPoeng`-type,
skrivefeil i en testkommentar), 5 avvist. `npm run lint`/`tsc --noEmit` 0 feil, `npm
test` 180/180 grønt (uendret antall — ingen av patchene la til nye tester).

## Review Triage Log

1 blind-hunter-gjennomgang (oneshot-ruten), 7 funn.

1. Ingen eksportert type for returverdien — kodebasens egen konvensjon
   (`src/domain/fly-premium.ts`s `FlyPremiumNiva`) eksporterer navngitte typer for
   multi-felt domain-retur nettopp så kallere (Story 3.2) kan importere formen.
   **Verdikt: low, reelt.** **Rute: patch** — lagt til `OverfortOgVentendeTrumfPoeng`.
2. Skrivefeil "grener" -> "grenser" i en testkommentar. **Verdikt: low, trivielt.**
   **Rute: patch**.
3. Ingen vakt mot `overforingsgrenseOre <= 0` (divisjon-med-null -> `NaN`, propagerer
   silent). **Verdikt: ikke oppnåelig i praksis** — ingen kaller eksisterer ennå (Story
   3.2 ikke bygget), og alle reelle satser/grenser er positive data by konstruksjon
   (`docs/verifiseringsliste.md`, `prisma/seed.ts`) — samme "stol på kalleren, vakt ikke
   mot utilgjengelig tilstand"-presedens som ble avgjort for negativ beløp/sats i Story
   2.2/2.3s reviewer. **Avvist.**
4. Ingen test for negativt `trumfKronerOpptjentOre`. **Verdikt: ikke oppnåelig** —
   `oppsett/mal/handlinger.ts` avviser allerede `trumfKronerOre < 0` ved lagring
   (linje 77-78), og hvert lagrede kjøps Trumf-kroner er alltid >= 0
   (`beregnTrumfBonusOre` returnerer aldri negativt) — summen kan derfor aldri bli
   negativ. **Avvist.**
5. Spec/sprint-status fortsatt "in-progress" selv om verifisering er ferdig. **Verdikt:
   false** — dette ER nøyaktig neste steg i samme arbeidsflyt (Finalize Spec), ikke en
   reell inkonsistens.
6. Ingen test ved en eksakt 2x/3x-grense med 0 i rest. **Verdikt: false** —
   400-kroner-testen ER nøyaktig 2 hele grenser med 0 i rest; reviewer overså at
   400 = 2 x 200.
7. Ingen `trumfKoblet: false`-test med ikke-standard grense/sats. **Verdikt: low,
   marginal** — samme kodevei og assertion som den eksisterende testen ville truffet
   uansett hvilke tall som sendes inn; ingen reell ekstra verifiseringsverdi. **Avvist.**