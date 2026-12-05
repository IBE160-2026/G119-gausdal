---
title: 'Før kjøp-skjermen'
type: 'feature'
created: '2026-12-05'
status: 'done'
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
- [x] `src/app/(app)/for-kjop/beregn-visning.ts` (ny) -- ren sammenstillingsfunksjon --
  FR-22, FR-23, FR-2.
- [x] `src/app/(app)/for-kjop/for-kjop-form.tsx` (ny) -- live skjema, ingen
  Beregn-knapp -- UX-DR7, UX-DR15.
- [x] `src/app/(app)/for-kjop/page.tsx` -- datainnhenting -- FR-22.
- [x] `src/app/components/anbefalingskort.tsx` (ny) -- UX-DR12.
- [x] `src/app/tema.css` -- `.anbefalingskort*`.
- [x] `tests/for-kjop-beregn-visning.test.ts`, `tests/for-kjop-page.test.ts`,
  `tests/anbefalingskort.test.ts` (nye).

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

Dispatchet til egen agent (dispatch-rute, gitt størrelsen). Verifisert selv etterpå.

**Filer:** `src/app/(app)/for-kjop/beregn-visning.ts` (ny, ren funksjon), `src/app/(app)/
for-kjop/for-kjop-form.tsx` (ny, client), `src/app/(app)/for-kjop/page.tsx`
(full omskriving av stubben), `src/app/components/anbefalingskort.tsx` (ny),
`src/app/tema.css` (nye klasser, FØRSTE bruk av `--farge-accent-soft`),
`tests/for-kjop-beregn-visning.test.ts`, `tests/for-kjop-page.test.ts`,
`tests/anbefalingskort.test.ts` (alle nye).

**Egen verifisering (før review):** bekreftet AC-eksempelets tall (160/120/268/228/108)
ved å spore koden manuelt. `npm run lint`/`tsc --noEmit` 0 feil, `npm test` 218/218.
Egen Docker/HTTP-verifisering mot ekte Postgres (ikke bare agentens egenrapport, og ikke
bare mock-tester): logget inn som den seedete testbrukeren, hentet `/for-kjop`,
bekreftet i selve HTML/flight-payloaden at begge kort (Amex 20, Mastercard 15), alle ni
butikker (`amexGodtas: true`), `trumfBonusSatsPer100Kr: 1`, `trumfKoblet: true` og
tom-tilstand-teksten faktisk nådde klienten korrekt.

**3 parallelle gjennomganger (blind-hunter, edge-case-hunter, verification-gap), 16
unike funn etter dedupe, alle selv verifisert mot koden FØR triage — inkludert å lese
`registrer-kjop/kjop-validering.ts` på nytt og krysjekke mot epics.md's eksakte AC-tekst
for Story 4.1 for å avgjøre et par motstridende tolkninger.**

**Patchet (10):** Viktigst — "Trumf: 0 poeng" ble vist UTEN noen forklaring når
`trumfKoblet` var usann i en faktisk Trumf-butikk (epics.md's Story 4.1-AC krever
eksplisitt "årsaken følger med") — rettet med et nytt `trumfForklaring`-felt som velger
mellom to tekster (eller `null`). En knekt "Godtas i ."-setning når "Annen butikk" var
valgt med tomt fritekstfelt — rettet ved å utvide tom-tilstanden til også å dekke tomt
butikknavn. Uavgjort-tiebreaket avhengte av en ikke-garantert databaserekkefølge —
rettet med en deterministisk `orderBy`. Skjermleser-annonseringen kunne bli støyende
under fritekst-tasting — rettet med en 500 ms debounce KUN på selve annonseringsteksten
(de visuelle kortene oppdateres fortsatt instant, UX-DR7 uendret). "Godtas i {butikk}"
viste brukerens rå skrivemåte i stedet for butikkens kanoniske navn — rettet. Pluss 4
nye tester (render-test av `Anbefalingskort`, selektiv fail-gracefully-filtrering, kun
én av to Trumf-satser mangler, `amexGodtas: false` på en funnet butikk) og en rettet
testantall-rapportering (faktisk 36 nye, ikke 20).

**Utsatt til `deferred-work.md` (2, ingen av dem regresjoner fra denne historien):**
- `Poengfordeling`/`kjop-validering.ts` (Story 2.4) gater ALDRI Trumf-poeng på
  `trumfKoblet`, i motsetning til denne historiens (korrekte, AC-krevde) gating — en
  reell, pre-eksisterende inkonsistens mellom "Før kjøp"-forhåndsvisningen og det som
  faktisk vises rett etter et registrert kjøp, men Story 2.4s allerede skipede kode,
  ikke noe denne historien skal endre.
- Ingen automatisert vakt (lint/test) hindrer `for-kjop-form.tsx` fra noensinne å kalle
  en Server Action/`fetch` — verifisert manuelt, men ikke verdt ny infrastruktur for én
  komponent.

**Avvist (3):** to kort der bare ett har gyldig sats viser ingen indikasjon på det
andre — matcher det etablerte "fail gracefully, vis aldri en DB-konfigurasjonsfeil"-
mønsteret Hjem allerede bruker; "Annen butikk"-fritekst nullstilles ikke ved bytte bort
og tilbake — bekreftet identisk med `RegistrerKjopForm`, eksplisitt krevd av spec-ens
Boundaries; duplikerte kort-kode-konstanter — bekreftet pre-eksisterende kodebase-bredt
mønster.

**Egen verifisering (etter patch):** `npm run lint`/`tsc --noEmit` 0 feil, `npm test`
237/237 grønt (opp fra 218). Bygget Docker-containeren på nytt med den patchede koden,
logget inn på nytt og bekreftet `/for-kjop` fortsatt svarer 200 med korrekt data i
payloaden (ingen krasj fra de nye feltene `trumfForklaring`/`butikkNavnVisning`). Selve
den LIVE tastetrykk-for-tastetrykk-oppdateringen og debounce-timingen er IKKE sett i en
ekte nettleser av noen i denne prosessen (ingen nettlesertilgjengelig verktøy tilgjengelig
for verken implementeringsagenten eller meg) — dette er dekket av 26 enhetstester mot
den samme rene funksjonen klienten kaller, men Annelis egen nettleser-bekreftelse er
spesielt viktig for akkurat denne historien.

## Spec Change Log

## Review Triage Log

3 parallelle gjennomganger (blind-hunter, edge-case-hunter, verification-gap) mot hele
diffen, 16 unike funn etter dedupe.

1. [Høyest] "Trumf: 0 poeng" uten forklaring når `trumfKoblet` er usann i en faktisk
   Trumf-butikk — bekreftet av alle tre reviewere, og epics.md's Story 4.1-AC krever
   eksplisitt "årsaken følger med". **Rute: patch** — nytt `trumfForklaring`-felt.
2. "Godtas i ." (knekt setning) når "Annen butikk" er valgt med tomt fritekstfelt men
   gyldig beløp. **Rute: patch** — tom-tilstanden utvidet til også å dekke tomt
   butikknavn.
3. Uavgjort-tiebreak avhenger av en ikke-garantert DB-rekkefølge
   (`brukerKort.findMany` uten `orderBy`). **Rute: patch** — deterministisk `orderBy`
   lagt til.
4. Skjermleser-annonsering støyende under fritekst-tasting (ingen debounce på
   selve beregningen, per UX-DR7). **Rute: patch** — 500 ms debounce KUN på
   aria-live-teksten, visuelle kort uendret instant.
5. "Godtas i {butikk}" viste rå brukerinnskrevet skrivemåte, ikke kanonisk butikknavn.
   **Rute: patch** — nytt `butikkNavnVisning`-felt.
6. Ingen render-test av `Anbefalingskort` (bare data-laget testet). **Rute: patch** —
   ny `tests/anbefalingskort.test.ts` (renderToStaticMarkup, samme mønster som
   `kjopsrad.test.ts` — ikke begrenset av den kjente testing-library-mangelen, siden
   komponenten ikke har hooks).
7. "Fail gracefully"-testen for manglende kortsats beviste ikke selektiv filtrering
   (bare "alt filtreres bort", ikke "ett gyldig overlever ved siden av ett ugyldig").
   **Rute: patch** — ny test med to kort, én mangler sats.
8. `trumfSatser: null`-testen dekket bare "begge satser mangler", ikke "akkurat én".
   **Rute: patch** — ny test.
9. `amexGodtas: false` på en FUNNET butikk var utestet (alle fixtures hadde `true`).
   **Rute: patch** — ny test.
10. Rapportert testantall ("20 nye") var feil (faktisk 17, nå 36 etter patch-runden).
    **Rute: patch** (dokumentasjon) — korrigert.
11. `Poengfordeling`/`kjop-validering.ts` (Story 2.4) gater ikke Trumf-poeng på
    `trumfKoblet`, i motsetning til denne historien. **Verdikt: reelt, men
    pre-eksisterende Story 2.4-kode, ikke en regresjon herfra.** **Rute: defer** —
    logget i `deferred-work.md`.
12. Ingen automatisert vakt mot at `for-kjop-form.tsx` kaller en Server Action/`fetch`.
    **Verdikt: reelt, men mer infrastruktur enn denne historien skal bygge.** **Rute:
    defer** — logget i `deferred-work.md`.
13. To kort, bare ett med gyldig sats -> det andre forsvinner stille. **Verdikt: false
    som "mangel"** — matcher det allerede etablerte fail-gracefully-mønsteret Hjem
    bruker for akkurat samme "skal ikke skje"-kategori. **Avvist.**
14. "Annen butikk"-fritekst nullstilles ikke ved bytte bort og tilbake. **Verdikt:
    false som "ny regresjon"** — identisk, bevisst gjenbrukt mønster fra
    `RegistrerKjopForm`, eksplisitt krevd av Boundaries. **Avvist.**
15. Duplikerte kort-kode-konstanter per fil. **Verdikt: low, pre-eksisterende
    kodebase-bredt mønster.** **Avvist.**
16. Flere mindre funn (f.eks. aria-live uten debounce i utgangspunktet — dekket av #4
    over; alle øvrige funn fra de tre rapportene er dekket av punktene over eller var
    rene "ikke-funn" reviewerne selv bekreftet var korrekte).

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
