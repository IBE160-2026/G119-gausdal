---
title: 'Fremdriftsbar på Hjem'
type: 'feature'
created: '2026-12-05'
status: 'done'
route: 'oneshot'
review_loop_iteration: 0
context: []
---

<frozen-after-approval reason="human-owned intent — do not modify unless human renegotiates">

## Intent

**Problem:** `Fremdriftsbar`/`Hovedtallkort` (Story 1.6) er allerede bygget forward-
kompatible med et "ventende"-segment, men Hjem sender i dag alltid `ventende={0}` --
Story 3.1s nye `beregnOverfortOgVentendeTrumfPoeng` er skrevet, men ikke koblet til noe.
Uten denne koblingen later Hjem som brukeren ikke har noen Trumf-poeng i det hele tatt
(FR-17), i stedet for å vise de ekte overført/ventende-tallene.

**Approach:** Koble Story 3.1s domain-funksjon inn i `(app)/page.tsx`:
- Hent totalt opptjente Trumf-kroner = `brukerProfil.trumfKronerOre` (startverdi) +
  `SUM(Poengtransaksjon.trumfKronerOre WHERE kilde='TRUMF' AND bruker=meg)` (ny
  `db.poengtransaksjon.aggregate`, samme mønster som den eksisterende KORT-aggregeringen).
- Slå opp de to aktive Trumf-satsene via den allerede eksisterende
  `hentAktivSats()` (`registrer-kjop/sats.ts`): `TRUMF_TIL_EUROBONUS` (13,5) og en NY
  `TRUMF_OVERFORINGSGRENSE`-rad (200 Trumf-kroner = 20 000 øre) lagt til i
  `prisma/seed.ts`s `SATS_SEED` -- samme SK-5/AR-4 "satser er data"-begrunnelse som de
  fire eksisterende radene, ikke en hardkodet konstant i koden. `verifisertDato` settes
  til samme dato som `TRUMF_TIL_EUROBONUS` (2026-11-17) -- `docs/verifiseringsliste.md`
  punkt 4 bekrefter satsen OG grensen sammen, fra samme Trumf-app-skjermbilde.
- Kall `beregnOverfortOgVentendeTrumfPoeng(totalOpptjentOre, grenseOre, satsPoengPerKrone,
  brukerProfil.trumfKoblet)`.
- «Poeng nå» = `bonuspoengIDag + kortpoengSum + overfortPoeng` (IKKE ventende -- AC).
- `Hovedtallkort` får en ny `ventende`-prop, sendt videre til `Fremdriftsbar` (som
  allerede bruker den riktig -- ingen endring der).
- CSS: en `width`-overgang på de to segmentene, men BARE under
  `@media (prefers-reduced-motion: no-preference)` -- usynlig/av som standard,
  aktivert bare når brukerens system tillater bevegelse (motsatt av å skru AV en
  animasjon som ellers alltid kjører).
- Hvis en av de to Trumf-sats-oppslagene uventet mangler (skal ikke skje, samme
  "fail gracefully"-filosofi som resten av Hjem): behandles Trumf-bidraget som 0/0 i
  stedet for å krasje hele Hjem-siden.

**Aldri:** ingen endring i `beregnOverfortOgVentendeTrumfPoeng`/`beregnProsenter` selv
(begge allerede riktige og testet) -- denne historien er ren DATA-wiring. Ingen ny
migrering (den nye Sats-raden er en vanlig seed-rad i en allerede eksisterende tabell).
Ingen fokus-/klikk-logikk på kortet (Mål-detalj er fortsatt Epic 7s ansvar, uendret fra
Story 1.6 Boundaries).

</frozen-after-approval>

## Implementation Notes

Implementert direkte (liten endring, ingen dispatch til egen agent).

**Endret:** `prisma/seed.ts` (ny `TRUMF_OVERFORINGSGRENSE`-rad i `SATS_SEED`, ingen
migrering -- samme tabell), `src/app/(app)/page.tsx` (ny TRUMF-aggregat + to
`hentAktivSats`-oppslag, `beregnOverfortOgVentendeTrumfPoeng`-kall, «poeng nå» nå
inkluderer `overfortPoeng`), `src/app/components/hovedtallkort.tsx` (ny `ventende`-prop
sendt til `Fremdriftsbar`, som allerede brukte den riktig uendret), `src/app/tema.css`
(bredde-overgang BARE under `prefers-reduced-motion: no-preference`). Oppdatert
`tests/prisma-seed-data.test.ts` (6 satser, ny rad-test, "verifisert sammen"-test) og
`tests/hjem-page.test.ts` (ny `hentAktivSats`-mocking, 5 nye tester).

**Verifisering utført av meg:** `npm run lint`/`tsc --noEmit` 0 feil, `npm test` 185/185
grønt (opp fra 180). Egen Docker-verifisering mot ekte Postgres (ikke bare mock-tester):
seedet den nye `TRUMF_OVERFORINGSGRENSE`-raden, opprettet en ekte testbruker med
startverdi 150 Trumf-kroner + et kjøp som gir 50 Trumf-kroner til (200 totalt, nøyaktig
én hel grense) -- Hjem viste "4 700" poeng (1000 bonuspoengIDag + 1000 kortpoeng + 2700
overført) og `aria-label="4 700 av 180 000 poeng"` (ingen "venter"-klausul, siden
ventende=0). Hevet Trumf-kroner til 250 (én grense + 50 ventende) -- Hjem viste
`aria-label="4 700 av 180 000 poeng, 675 venter på overføring"`, eksakt samme
formuleringsmønster som AC-eksempelet. Ryddet testbrukeren etterpå.

**Etter review-runden:** 5 funn rettet (ny automatisert test for "ventende > 0"-
scenariet, en test for "akkurat ÉN Trumf-sats mangler", en negativ "ingen venter-tekst"-
sjekk på grense-testen, en ny isolert `tests/hovedtallkort.test.ts`, en lang kodelinje i
`(app)/page.tsx` brutt opp), 3 avvist. `npm run lint`/`tsc --noEmit` 0 feil, `npm test`
189/189 grønt (opp fra 185, 4 nye).

## Review Triage Log

1 blind-hunter-gjennomgang (oneshot-ruten), 8 funn.

1. Ingen automatisert test for "ventende > 0" på Hjem — bare manuelt Docker-verifisert.
   **Verdikt: medium, reelt** — selve kjernen i historien. **Rute: patch** — ny test
   med 25 000 øre (1 grense + 5000 ventende), sjekker eksakt skjermleser-tekst.
2. "fail gracefully"-testen dekket bare "begge satser mangler", ikke "akkurat én" (koden
   har egen `a && b`-logikk for nettopp det). **Verdikt: low-medium, reelt.** **Rute:
   patch** — delt i to tester.
3. Grense-testen (nøyaktig én hel grense) mangler en negativ sjekk for at ingen
   "venter"-tekst vises. **Verdikt: low, trivielt.** **Rute: patch** — lagt til.
4. Rollout/reseed-gap: et allerede provisjonert miljø må kjøre `prisma db seed` på nytt
   for å få den nye Sats-raden. **Verdikt: reelt, men ikke oppnåelig nå** — ingen miljø
   utenom lokal utvikling finnes ennå (Epic 5 ikke bygget). **Rute: defer** — logget i
   `deferred-work.md`.
5. Ekstra DB-kall (1 aggregat + 2 sats-oppslag) kjøres uansett, selv for brukere med
   `trumfKoblet: false`. **Verdikt: low** — matcher allerede eksisterende "hent bredt,
   avgjør i applikasjonskoden"-mønster resten av Hjem-siden bruker (Companion
   Ticket/Fly Premium hentes også uansett). **Avvist.**
6. Den nye CSS-bredde-overgangen kan være uten synlig effekt i noen navigasjonsstier
   (Server Component, ingen klient-tilstand å animere FRA på første last). **Verdikt:
   ikke en funksjonsfeil** — AC-kravet (ingen animasjon under reduser-bevegelse) er
   oppfylt uansett, og tillegget er risikofritt selv om det skulle vise seg å ikke gi
   synlig effekt i alle stier. **Avvist.**
7. Ingen isolert komponenttest for at `Hovedtallkort` sender `ventende` videre til
   `Fremdriftsbar` (bare dekket indirekte via `hjem-page.test.ts`s DB-mocking).
   **Verdikt: low, rimelig.** **Rute: patch** — ny `tests/hovedtallkort.test.ts`.
8. En kodelinje i `(app)/page.tsx` ble 112 tegn bred. **Verdikt: low, trivielt.**
   **Rute: patch** — brutt opp over flere linjer.