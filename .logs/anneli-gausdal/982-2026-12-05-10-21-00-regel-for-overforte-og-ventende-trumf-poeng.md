# Regel for overførte og ventende Trumf-poeng

## 2026-12-05 kl. 10:21 — Anneli Gausdal

### Oppgave
Implementere `_bmad-output/implementation-artifacts/spec-3-1-regel-for-overforte-og-ventende-trumf-poeng.md`
(Story 3.1, første historie i Epic 3): en ren domain-funksjon som skiller Trumf-poeng
som faktisk er overført til EuroBonus (hele 200-Trumf-kroner-grenser opptjent) fra poeng
som bare venter på overføring (resten under neste grense) — uten dette skillet (FR-17)
kunne Hjem/fremdriftsbaren (Story 3.2) vist et tall som later som poengmålet er nærmere
enn det faktisk er.

### Plan
- Kompilerte `epic-3-context.md` først (fantes ikke — første historie i epicen).
- Ny funksjon `beregnOverfortOgVentendeTrumfPoeng` i `src/domain/trumf.ts` (samme fil som
  Story 2.3s tre eksisterende Trumf-funksjoner): tar opptjente Trumf-kroner,
  overføringsgrense, sats og `trumfKoblet` som argumenter (ALDRI hardkodet 200/13,5 inni
  funksjonen, SK-5/AR-4), returnerer `{ overfortPoeng, ventendePoeng }`, begge rundet ned
  hver for seg (AR-5/NFR-8).
- Oneshot-ruten (liten, ren, ingen migrasjon/UI/intent-gap) — implementert direkte, én
  blind-hunter-gjennomgang i stedet for full 3-lags review.

### Resultat
**Kode:** `src/domain/trumf.ts` fikk `beregnOverfortOgVentendeTrumfPoeng` (gjenbruker
`beregnTrumfPoeng` internt for begge delberegningene) + en eksportert
`OverfortOgVentendeTrumfPoeng`-type (lagt til etter review, se under). `tests/domain/
trumf.test.ts` fikk 7 nye tester som dekker alle fire AC-grensetilfellene (0, 199,99,
200, 400 Trumf-kroner), et "to hele grenser + rest"-tilfelle, "ikke koblet"-regelen
(FR-5), og en kilde-agnostisk test med andre tall enn de faktiske dataene.

**Egen verifisering (før review):** regnet gjennom alle fire grensetilfellene for hånd
før koden ble skrevet. `npm run lint`/`tsc --noEmit` 0 feil, `npm test` 180/180 (opp fra
173).

**1 blind-hunter-gjennomgang, 7 funn, alle selv verifisert mot koden:**
- **Patchet (2):** manglende eksportert type for returverdien (matcher
  `fly-premium.ts`s `FlyPremiumNiva`-konvensjon — nyttig for Story 3.2 som skal kalle
  denne); en skrivefeil i en testkommentar ("grener" -> "grenser").
- **Avvist (5):** divisjon-med-null-vakt og negativt-beløp-test (begge "ikke oppnåelig i
  praksis" — ingen kaller finnes ennå, og `oppsett/mal/handlinger.ts` avviser allerede
  negativ startverdi ved lagring; samme "stol på kalleren"-presedens som Story 2.2/2.3);
  "status fortsatt in-progress" (feil forståelse av rekkefølgen — var nøyaktig neste
  steg); "ingen test ved eksakt 2×/3× grense" (faktisk feil — 400-kroner-testen ER
  nøyaktig 2× grensen); en marginal/redundant test-forespørsel.

`npm run lint`/`tsc --noEmit` 0 feil, `npm test` 180/180 grønt (uendret antall — patchene
la ikke til nye tester).

**Landet i 2 commits** på `claude/eager-carson-eldvjj`: f6a864a (funksjonen + tester),
9b76362 (epic-3-context, spec til `done`, triage-logg, sprint-status). Spec-filens
`status: 'done'`. `sprint-status.yaml` har `3-1-regel-for-overførte-og-ventende-trumf-poeng`
satt DIREKTE til `done` (ikke `review`) — ren domain-funksjon uten UI, ingenting å
nettleser-bekrefte, samme mønster som Story 2.1-2.3.

### Åpne punkter
- Ingen nye. (Story 2.5 og 2.6s manuelle nettleser-bekreftelser står fortsatt åpne fra
  tidligere økter, se `issues.md`.)
- Ikke pushet til GitHub ennå (venter på eksplisitt forespørsel).

Speiles i `issues.md` (ingen nye punkter å legge til denne gangen).
