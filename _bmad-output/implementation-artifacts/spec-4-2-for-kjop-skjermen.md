---
title: 'Før kjøp-skjermen'
type: 'feature'
created: '2026-12-05'
status: 'ready-for-dev'
route: 'dispatch'
review_loop_iteration: 0
context: []
---

<frozen-after-approval reason="human-owned intent — do not modify unless human renegotiates">

## Intent

**Problem:** `/for-kjop`-fanen er i dag bare en "Kommer snart"-stub (Story 1.2). Story
4.1s `beregnAnbefaltKort` finnes, men ingen skjerm bruker den -- brukeren kan ikke se
hvilket kort som gir flest poeng FØR hen betaler i butikken.

**Approach:** Bygg skjermen med LIVE beregning i nettleseren -- siden domain-funksjonene
(`beregnAnbefaltKort`, `beregnTrumfBonusOre`, `beregnTrumfPoeng`) er helt rene (AR-2,
ingen DB/nettverk), kjøres de direkte i en client-komponent for hvert tastetrykk, uten
noen Server Action-rundtur eller "Beregn"-knapp (UX-DR7).

- `(app)/for-kjop/page.tsx` (Server Component, erstatter stubben): henter brukerens
  `BrukerKort` (+kort.kode/navn), alle `Butikk`-rader (navn + `amexGodtas`), og de tre
  relevante aktive satsene via den eksisterende `hentAktivSats()`
  (`registrer-kjop/sats.ts`): Amex/Mastercards KORTPOENG-satser, Trumf TRUMF_BONUS
  (vanlig 1 %-sats -- IKKE Trippel-Trumf, se Aldri), og TRUMF_TIL_EUROBONUS. Sender alt
  som props til en ny client-komponent.
- `(app)/for-kjop/for-kjop-form.tsx` (ny, client): samme butikk-select+"Annen
  butikk"-fritekst-mønster som `RegistrerKjopForm` (konsistens, UX-DR12), og et
  beløpsfelt (`inputMode="decimal"`, UX-DR15). På hver endring: slår opp butikken
  case-insensitivt i den medsendte `butikker`-lista (samme logikk som
  `kjop-validering.ts`, men i klienten -- ingen database her), avgjør
  `amexGodtas`/`erTrumfButikk`, kaller `beregnAnbefaltKort` for brukerens kort(ene) og
  (uendret) `beregnTrumfBonusOre`/`beregnTrumfPoeng` for Trumf-delen.
- Selve beregnings-/sammenstillings-logikken (butikk-oppslag -> kandidater -> kall til
  domain-funksjonene -> ferdig visningsstruktur) trekkes ut som en egen, EKSPORTERT ren
  funksjon (f.eks. `beregnForKjopVisning(...)`) i samme fil eller en søsterfil --
  testbar uten DOM/klikk-simulering (samme mønster som `beregnProsenter`/
  `beregnKjopsradPoeng` er testet i dag), siden prosjektet ikke har
  `@testing-library/react` (allerede kjent, utsatt grense).
- Ny `src/app/components/anbefalingskort.tsx`: ett kort per kandidatkort (navn,
  kort-poeng-rad, Trumf-poeng-rad med "ca." når støttet, sum -- samme visuelle mønster
  som `Poengfordeling`, men med kortnavn-tittel og en "Anbefalt"-merkelapp
  (`accent-soft`-bakgrunn + aksent-kant, DESIGN.md) på det anbefalte kortet).
  Forklaringstekst per kort: "Godtas i {butikk}." på det anbefalte/godtatte, "Godtas
  ikke her." på et ikke-godtatt kort, "Denne butikken gir ikke Trumf-poeng i appen
  ennå." (gjenbrukt ordrett fra `Poengfordeling`) når butikken er utenfor de ni.
- Skjermleser (UX-DR13): en `aria-live="polite"`-region som til enhver tid beskriver
  gjeldende anbefaling i klartekst (f.eks. "Amex Elite anbefales med 268 poeng.
  Mastercard Premium gir 228 poeng."), oppdatert ved hver endring.
- Tom tilstand: ingen gyldig beløp (tomt eller 0) -> rolig tekst ("Skriv inn butikk og
  beløp for å se en anbefaling."), INGEN feilmelding, ingen anbefalingskort.

**Aldri:** ingen Trippel-Trumf-avkrysning på denne skjermen (AC/eksempelet bruker bare
normalsatsen, og Flow 1 i EXPERIENCE.md viser ingen slik kontroll) -- alltid den vanlige
1 %-Trumf-satsen. Ingen avveiningssetning ("nærmere et terskelmål") -- det er FR-24,
eksplisitt Epic 7 Story 7.5s ansvar (se epic-4-context.md Cross-Story Dependencies).
Ingen "snarvei fra Hjem"-lenke bygges her -- AC-ene tester bare selve
Før-kjøp-skjermens egen oppførsel, ikke navigasjonsveien dit. Ingen lagring/database-
skriving noe sted -- ren visning (FR-22), ingenting "bekreftes" eller persisteres.

## Boundaries & Constraints

**Always:**
- Butikk-/kort-/sats-oppslag i `for-kjop-form.tsx` MÅ matche
  `kjop-validering.ts`s regler nøyaktig (case-insensitiv butikk-match, samme
  `KORT_KODE_TIL_SATS_KILDE`-mapping) -- en bruker skal se den SAMME anbefalingen her
  som hun ville fått ved faktisk registrering.
- `amexGodtas` for en butikk som IKKE finnes i `butikker`-lista (fritekst utenfor de
  ni) er alltid `false` (FR-23: "ellers Mastercard") -- samme som `erTrumfButikk` da
  også er `false`.
- Ett kort (FR-2): ingen sammenligning, bare det ene kortets kort/Trumf/sum vises,
  uten "Anbefalt"-merkelapp (ingenting å sammenligne med).

**Never:**
- Ikke kall noen Server Action for selve beregningen -- alt skjer med allerede
  medsendte data og rene funksjoner i klienten (UX-DR7: ingen "Beregn"-knapp, ingen
  nettverks-latency per tastetrykk).
- Ikke bygg et nytt butikk-"Annen butikk"-mønster -- gjenbruk `RegistrerKjopForm`s
  eksisterende sentinel-verdi-mønster identisk.

## I/O & Edge-Case Matrix

| Scenario | Input / State | Expected Output / Behavior | Error Handling |
|---|---|---|---|
| AC-eksempelet | 800 kr, KIWI, begge kort | Amex Elite 160+108=268 poeng «Anbefalt», Mastercard 120+108=228 poeng, begge "ca. 108" | N/A |
| Amex ikke godtatt | 800 kr, fritekst-butikk utenfor de ni | Mastercard anbefales, Amex merkes "Godtas ikke her", Trumf 0 med forklaring | N/A |
| Ett kort | 800 kr, KIWI, bare Amex Elite | Bare Amex Elite vises, ingen "Anbefalt"-merkelapp | N/A |
| Trumf ikke koblet | 800 kr, KIWI, `trumfKoblet: false` | Trumf-poeng 0 på begge kort, ingen "ca." | N/A |
| Tomme felt | Beløp tomt/0 | Rolig tom tilstand, ingen anbefalingskort, ingen feilmelding | N/A |
| Skjermleser | Beløp/butikk endres | `aria-live`-regionen oppdateres med ny anbefaling i klartekst | N/A |

</frozen-after-approval>

## Code Map

- `src/app/(app)/for-kjop/page.tsx` -- full omskriving av stubben. Henter `brukerKort`
  (+kort), `butikker` (navn+amexGodtas), tre `hentAktivSats()`-kall (gjenbrukt fra
  `src/app/registrer-kjop/sats.ts`). Samme "skal ikke skje"-fallback som
  `(app)/page.tsx` hvis en sats mangler.
- `src/app/(app)/for-kjop/for-kjop-form.tsx` (ny, client) -- skjema + live
  beregningstilstand, rendrer `Anbefalingskort` per kandidat + `aria-live`-region +
  tom tilstand.
- `src/app/(app)/for-kjop/beregn-visning.ts` (ny) -- eksportert ren funksjon
  `beregnForKjopVisning(...)` (butikk-oppslag -> kandidater -> kaller
  `beregnAnbefaltKort`/`beregnTrumfBonusOre`/`beregnTrumfPoeng` fra `src/domain/` --
  ingen duplisert logikk, bare sammenstilling). Testbar isolert.
- `src/app/components/anbefalingskort.tsx` (ny) -- ett kort, samme rad-mønster som
  `src/app/components/poengfordeling.tsx` men med kortnavn-tittel + "Anbefalt"-
  merkelapp + godtas-forklaring.
- `src/app/tema.css` -- `.anbefalingskort*` (samme `accent-soft`/aksent-kant-mønster
  som `DESIGN.md` beskriver for "Anbefalt"), tom-tilstand-klasse.
- `tests/for-kjop-beregn-visning.test.ts` (ny) -- AC-eksempelet, FR-23, FR-2, Trumf
  ikke koblet, butikk utenfor de ni, tomt beløp.
- `tests/for-kjop-page.test.ts` (ny) -- samme mock-mønster som `tests/hjem-page.test.ts`
  (krevSesjon/db/hentAktivSats mocket), bekrefter riktige props sendes til formen.

## Tasks & Acceptance

**Execution:**
- [ ] `src/app/(app)/for-kjop/beregn-visning.ts` (ny) -- ren sammenstillingsfunksjon --
  FR-22, FR-23, FR-2.
- [ ] `src/app/(app)/for-kjop/for-kjop-form.tsx` (ny) -- live skjema, ingen
  Beregn-knapp -- UX-DR7, UX-DR15.
- [ ] `src/app/(app)/for-kjop/page.tsx` -- datainnhenting -- FR-22.
- [ ] `src/app/components/anbefalingskort.tsx` (ny) -- UX-DR12.
- [ ] `src/app/tema.css` -- `.anbefalingskort*`.
- [ ] `tests/for-kjop-beregn-visning.test.ts`, `tests/for-kjop-page.test.ts` (nye).

**Acceptance Criteria:**
- Given jeg er på Før kjøp, when jeg skriver beløp og velger butikk, then
  anbefalingskortene oppdateres mens jeg skriver, uten Beregn-knapp (UX-DR7), og det
  anbefalte kortet er merket med forklaring, begge kort viser poeng per kilde og sum.
- Given butikken er utenfor de ni eller Amex ikke godtas, when jeg ser anbefalingen,
  then jeg ser forklaringen i klartekst (UX-DR12).
- Given felt er tomme, when jeg åpner skjermen, then jeg ser en rolig tom tilstand
  uten feilmelding.
- Given jeg bruker skjermleser, when anbefalingen endres, then den nye anbefalingen
  leses opp, og tallfeltet har talltastatur med komma (UX-DR13, UX-DR15).
- Given appen kjører uten KI-nøkkel, when jeg bruker Før kjøp, then alt virker (FR-25,
  NFR-1) -- skjermen bruker ingen KI/nettverkskall i det hele tatt.

## Implementation Notes

## Spec Change Log

## Review Triage Log

## Verification

**Commands:**
- `npm run lint` -- 0 feil.
- `npx tsc --noEmit` -- 0 feil.
- `npm test` -- eksisterende tester grønt, pluss nye.
- `docker compose up --build` + testbruker med begge kort: skriv inn "Kiwi"/"800",
  bekreft 160/120/108-tallene og "Anbefalt"-merket, prøv en fritekst-butikk utenfor de
  ni, prøv tomt beløp.

**Manual checks (if no CLI):**
- Åpne `/for-kjop` i nettleser, skriv inn verdier, bekreft at ingenting lastes på nytt
  (ingen nettverks-spinner) mens du skriver.
