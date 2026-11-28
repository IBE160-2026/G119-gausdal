---
title: 'Hjem med startsaldo'
type: 'feature'
created: '2026-11-27'
status: 'done'
baseline_commit: 'bf14576a9d64a0266267f7aa2dd7253a9abedfaf'
route: 'dispatch'
review_loop_iteration: 0
context: []
---

<frozen-after-approval reason="human-owned intent — do not modify unless human renegotiates">

## Intent

**Problem:** Hjem (`src/app/(app)/page.tsx`) er i dag bare "Prosjektet er satt opp og kjører."
Brukeren ser ingenting av det hun nettopp la inn i oppsett — ikke poengmålet, ikke
startsaldoen, ingen fremdrift.

**Approach:** Bygg Hjem med et hovedtall-kort («poeng nå» av poengmål, med fremdriftsbar og
norsk tallformat), en tempolinje (fast tekst — ingen kjøp finnes før Epic 2), og ett mål-kort
per valgt mål (Poengmål alltid; Companion Ticket/Fly Premium bare hvis riktig kort faktisk
finnes). Fly Premiums mål-kort viser nærmeste nivå (ren sammenligning i `domain/`, FR-20).
Ingen ny database-migrering — alt leses fra `BrukerProfil`/`BrukerKort` fra Story 1.4/1.5.

## Boundaries & Constraints

**Always:**
- "Poeng nå" = `bonuspoengIDag` (startverdien). Den "ventende" Trumf-delen av fremdriftsbaren
  (AD-6/UX-DR4) er alltid `0` i denne historien — å regne den ut krever `Sats`-tabellen og
  13,5-poeng-per-Trumf-krone-raten, som er Epic 2s ansvar (AD-4, ikke bygget ennå). Baren
  tegnes likevel med to segmenter (gjenbrukbar komponent, UX-DR4), bare med ventende-segmentet
  tomt — se Code Map for forward-note til Epic 2/3.
- Fremdriftsbaren klampes visuelt til maks 100 % hvis `poengNå > poengmål`; teksten under og
  skjermleser-teksten viser likevel de ekte, uklampede tallene.
- Skjermleser-teksten på hovedtallet er nøyaktig "`{poengNå} av {poengmål} poeng`" i norsk
  tallformat (UX-DR13) når ventende er 0 — en ekstra ", X venter på overføring"-klausul legges
  til bare når ventende > 0 (ikke mulig i denne historien, men skrevet forward-kompatibelt).
- Tempolinjen viser alltid "Ingen dato ennå: du har ikke registrert kjøp de siste fire
  ukene." — ordrett (UX-DR12). Det finnes ingen `Kjøp`-tabell å spørre mot før Epic 2; dette
  er ikke betinget logikk ennå, bare fast tekst.
- Mål-kort for Companion Ticket vises bare hvis `harCompanionTicket` ER sann OG brukeren
  faktisk har Amex Elite i `BrukerKort` akkurat nå (sjekket på nytt her, ikke bare det lagrede
  flagget — kortet kan ha blitt fjernet igjen via `/oppsett` siden Story 1.4s `lagreOppsett`
  erstatter `BrukerKort`, se Story 1.5s tilsvarende re-sjekk-mønster). Samme for Fly
  Premium/Mastercard Premium.
- Companion Ticket-kortet viser bare navn og at det spores — INGEN utløpsdato, siden den datoen
  (FR-19: "bruker krysser av for opptjent billett og dato") ikke er fanget noe sted i skjemaet
  før Story 7.1 bygger det. Ikke finn på en dato.
- Fly Premium-kortet viser nærmeste nivå av `[75000, 125000, 200000]` og poeng som gjenstår,
  beregnet av en ren funksjon i `src/domain/` (FR-20) fra `bonuspoengSiste12Mnd`. Hvis
  `harFlyPremium` er sann men `bonuspoengSiste12Mnd` uventet er `null` (skal ikke skje, Story
  1.5 krever verdien når `harFlyPremium` er sann — defensivt likevel), behandles den som `0`
  i stedet for å krasje.
- Norsk tallformat (mellomrom som tusenskille) er en egen, ren funksjon med egen test — samme
  mønster som `parserKortvalg`/`tall.ts` (ingen database/nettverk).
- `trumfKoblet: false` (Story 1.4, et påkrevd felt — brukeren kan ha svart "Nei") er en
  nåbar tilstand EXPERIENCE.mds State Patterns-tabell nevner: "Trumf-poeng vises ikke i
  tempoet ... Lenke «Endre oppsett»." Den første delen er allerede trivielt sann her —
  tempoen er fast tekst uten noe Trumf-innhold i det hele tatt i denne historien. Lenken
  "Endre oppsett" er eksplisitt UTENFOR denne historien (Story 1.7 eier "endre oppsett") —
  nevnt her i stedet for å være stille om den, samme åpenhet som for Companion
  Ticket-datoen og Mål-detalj-trykket under.
- Trykk på Hovedtall-kortet åpner Mål-detalj i EXPERIENCE.mds komponenttabell — denne
  historien bygger ikke Mål-detalj (Epic 7s ansvar, se Never), så kortet er ikke trykkbart
  her. Nevnt eksplisitt, samme grunn som punktet over.
- Nye, navngitte komponenter (`Hovedtallkort`, `Fremdriftsbar`, `Malkort`) i
  `src/app/components/` — DESIGN.md navngir disse som gjenbrukte komponenter (Fremdriftsbar
  brukes også i den fremtidige Mål-detalj-skjermen), ikke bare inline markup i `page.tsx`.

**Never:**
- Ingen "Registrer kjøp"-knapp eller varselbanner i denne historien — begge krever
  funksjonalitet (kjøpsregistrering, halvveis-varsel) som ikke finnes før Epic 2/3 (FR-7/8/18).
  AC-en for denne historien nevner ikke disse.
- Ingen pull-to-refresh eller andre mobil-gester (EXPERIENCE.md nevner dette for Hjem, men
  ingen AC her krever det).
- Ingen Mål-detalj-skjerm (åpnes ved trykk på et mål-kort) — det er Epic 7s ansvar.
- Ikke rør `src/app/oppsett/`, `handlinger.ts`-filene, eller skjemaene fra Story 1.4/1.5.
- Ingen ny Prisma-migrering — all data finnes allerede.

## I/O & Edge-Case Matrix

| Scenario | Input / State | Expected Output / Behavior | Error Handling |
|----------|--------------|---------------------------|----------------|
| Ny bruker, ingen kjøp | `poengmal` og startverdier satt, ingen mål utover poengmål | Hovedtall, fremdriftsbar, "Ingen dato ennå"-tempo, ett mål-kort (Poengmål) | N/A |
| Ett kort, ingen tilleggsmål | bare Amex Elite, `harCompanionTicket: false` | Ingen Companion Ticket-kort vises | N/A |
| Companion Ticket valgt, kortet senere fjernet | `harCompanionTicket: true`, men `BrukerKort` mangler Amex Elite nå | Companion Ticket-kortet vises IKKE (re-sjekket mot ekte BrukerKort) | N/A |
| Fly Premium valgt | `harFlyPremium: true`, `bonuspoengSiste12Mnd: 80000` | Mål-kort viser "125 000" som nærmeste nivå, "45 000" igjen | N/A |
| Poeng over mål | `bonuspoengIDag: 185000`, `poengmal: 180000` | Bar vises full (100 %), tekst viser "185 000 av 180 000" | N/A |

</frozen-after-approval>

## Code Map

- `src/app/(app)/page.tsx` (Story 1.2, i dag plassholder) -- Server Component: henter
  `BrukerProfil` + `BrukerKort` for innlogget bruker (via `krevSesjon()`, samme mønster som
  `oppsett/mal/page.tsx`), rendrer `Hovedtallkort`/tempolinje/`Malkort`-listen.
- `src/app/krev-sesjon.ts`, `src/app/db.ts` (Story 1.3) -- gjenbrukes uendret.
- `prisma/schema.prisma` -- INGEN endring; `BrukerProfil.poengmal`/`bonuspoengIDag`/
  `harCompanionTicket`/`harFlyPremium`/`bonuspoengSiste12Mnd` og `BrukerKort` (Story 1.4/1.5)
  leses som de er.
- `src/app/norsk-format.ts` (ny) -- `formaterTall(n: number): string`, ren funksjon
  (mellomrom tusenskille), ingen database/nettverk.
- `src/domain/fly-premium.ts` (ny) -- `nermesteFlyPremiumNiva(poengSiste12Mnd: number):
  { niva: number; gjenstaende: number }` — ren funksjon (AD-2), sammenligner mot de FASTE,
  PRD-angitte nivåene `[75000, 125000, 200000]` (FR-20). Dette er IKKE en `Sats`-rad (AD-4
  gjelder poeng-per-100kr-rater, ikke disse faste programnivåene) — ingen avhengighet av
  Epic 2s `Sats`-tabell. Bekreftet mot ARCHITECTURE-SPINEs Capability→Architecture Map:
  "Fremdrift og mål (FR-17–21) | domain/ + lagrede transaksjoner | AD-2, AD-6" — FR-20 er
  eksplisitt nevnt der.
- `bonuspoengIDag` er alltid satt når `poengmal` er satt — begge skrives i samme
  `db.brukerProfil.update`-kall i `oppsett/mal/handlinger.ts` (Story 1.5), så det finnes
  ingen mellomtilstand der én er satt uten den andre.
- `src/app/components/nedre-navigasjon.tsx` (Story 1.2) -- mønster for nye, navngitte
  komponenter i samme mappe (`hovedtallkort.tsx`, `fremdriftsbar.tsx`, `malkort.tsx`).
- `src/app/tema.css` (Story 1.2/1.3/1.4) -- alle fargevariabler (`--farge-accent`,
  `--farge-pending`, `--farge-surface-raised`, `--farge-border-hairline`), avrunding
  (`--rounded-full`, `--rounded-md`) og skrifttyper (`--font-size-display`, `--font-size-
  title`, `--font-size-meta`) som de nye komponentene bruker, finnes allerede — ingen nye
  CSS-variabler nødvendig, bare nye klasser som bruker dem.
- `_bmad-output/planning-artifacts/ux-designs/ux-G119-gausdal-2026-11-24/DESIGN.md` -- kilde
  for Hovedtall-kort/Fremdriftsbar/Mål-kort-komponentene (farger, avrunding, layout) og
  norsk tallformat.
- `_bmad-output/planning-artifacts/ux-designs/ux-G119-gausdal-2026-11-24/EXPERIENCE.md` --
  Komponent-tabellen (Hovedtall-kort, Fremdriftsbar, Mål-kort) og State Patterns-tabellen
  ("Ny bruker uten kjøp", "Bruker har ett kort").
- Fremover (ikke del av denne historien): Epic 2/3 (Sats-tabell, kjøpstransaksjoner) fyller
  inn fremdriftsbarens ventende-segment, en ekte tempo-beregning, "Registrer kjøp"-knappen og
  varselbanneret. Epic 7 bygger Mål-detalj (åpnes fra et mål-kort) og Companion
  Ticket-utløpsdatoen.

## Tasks & Acceptance

**Execution:**
- [x] `src/app/norsk-format.ts` (ny) -- `formaterTall(n: number): string` (f.eks. `180000` →
  `"180 000"`) -- UX-DR14.
- [x] `tests/norsk-format.test.ts` (ny) -- vitest-tester (0, ett siffer, tre siffer, fire+
  siffer, negativt tall avvises ikke men formateres likt — poeng er aldri negative i
  praksis, men funksjonen skal ikke krasje) -- UX-DR14.
- [x] `src/domain/fly-premium.ts` (ny) -- `nermesteFlyPremiumNiva` -- FR-20.
- [x] `tests/domain/fly-premium.test.ts` (ny) -- vitest-tester (0 poeng → nivå 75000; midt
  mellom to nivåer; nøyaktig på et nivå; over 200000 → nivå 200000, 0 igjen) -- FR-20.
- [x] `src/app/components/fremdriftsbar.tsx` (ny) -- to segmenter (overført/ventende),
  klampet til 100 %, tallforklaring under, `aria-label` med nøyaktig teksten fra Boundaries
  -- UX-DR4, UX-DR13.
- [x] `src/app/components/hovedtallkort.tsx` (ny) -- "poeng nå" i `display`-typografi, "av
  {poengmål} poeng" i `meta`, bruker `Fremdriftsbar` -- UX-DR5, UX-DR14.
- [x] `src/app/components/malkort.tsx` (ny) -- generisk kort: tittel + én setning status,
  brukt for Poengmål/Companion Ticket/Fly Premium -- UX-DR6.
- [x] `src/app/(app)/page.tsx` -- henter `BrukerProfil`+`BrukerKort`, bygger
  `harAmexElite`/`harMastercardPremium` på nytt fra `BrukerKort` (ikke stol på lagrede flagg
  alene), rendrer `Hovedtallkort`, tempolinjen (fast tekst), og `Malkort`-listen (Poengmål
  alltid; Companion Ticket/Fly Premium betinget) -- FR-2, FR-3, FR-4, UX-DR5, UX-DR6, UX-DR12.
- [x] `src/app/tema.css` -- nye klasser for hovedtallkort/fremdriftsbar/malkort (bruker
  eksisterende variabler, se Code Map) -- UX-DR5, UX-DR6.

**Acceptance Criteria:**
- Given jeg har fullført oppsett og ikke har registrert kjøp, when jeg åpner Hjem, then jeg
  ser «poeng nå» fra mine startverdier av poengmålet, med en fremdriftsbar og norsk
  tallformat (`62 400`, `180 000`) (UX-DR5, UX-DR14); tempo viser «Ingen dato ennå: du har
  ikke registrert kjøp de siste fire ukene.» (UX-DR12).
- Given jeg bare har ett kort, when jeg åpner Hjem, then bare relevante mål vises (UX-DR6).
- Given jeg bruker skjermleser, when jeg møter hovedtallet, then det leses opp som «62 400 av
  180 000 poeng» (UX-DR4, UX-DR13).

## Implementation Notes

Implementert direkte (ingen `bmad-build`-runde/review-loop kjørt i denne sesjonen — bare
implementering, ikke en full dispatch-sykkel med flere reviewere).

Rekkefølge: `src/app/norsk-format.ts` + test, `src/domain/fly-premium.ts` + test (begge rene
funksjoner, verifisert mot I/O-matrisens eksempler før noe UI ble skrevet), så
`fremdriftsbar.tsx`, `hovedtallkort.tsx`, `malkort.tsx`, deretter `(app)/page.tsx` og til
slutt `tema.css`-klassene.

**Valg ikke eksplisitt diktert av spec-en:**
- `nermesteFlyPremiumNiva` bruker `poengSiste12Mnd <= niva` (ikke `<`) for å finne nivået —
  dette gjør at "nøyaktig på et nivå" gir `{ niva, gjenstaende: 0 }` for det nivået selv
  (ikke det neste), som er den eneste tolkningen som er konsistent med I/O-matrisens
  eksplisitte eksempel (`80000` → nivå `125000`, `45000` igjen) og med at `gjenstaende`
  betyr "poeng til dette nivået" (0 når du allerede har nådd det).
- Skjermleser-teksten (UX-DR13) er lagt på BÅDE `Hovedtallkort`s egen tekst-wrapper (siden
  Boundaries snakker om "hovedtallet" spesifikt) OG `Fremdriftsbar`s `role="img"`-element
  (siden Tasks eksplisitt krever `aria-label` der også, og komponenten skal kunne stå alene
  i den fremtidige Mål-detalj-skjermen). Dette gir en mindre dobbel-opplesing på Hjem i
  denne historien (samme tekst to ganger når en skjermleser sveiper gjennom kortet) — en
  bevisst avveining for å oppfylle begge kravene litterært, ikke en feil. De synlige
  tall-elementene inni `Hovedtallkort` er `aria-hidden` for å unngå en TREDJE opplesing av
  bare tallet uten kontekst.
- `Fremdriftsbar`s props er generiske (`overfort`/`ventende`/`mal`), ikke
  Hjem-/poengmål-spesifikke (`poengNa`/`poengmal`) — Code Map sier komponenten skal
  gjenbrukes i den fremtidige Mål-detalj-skjermen (Epic 7), og generiske navn gjør det
  tydelig at komponenten ikke er bundet til hovedtallets domenebegreper.
- Fly Premium- og Companion Ticket-statusteksten i `(app)/page.tsx` er egne, korte norske
  setninger jeg skrev ("45 000 poeng igjen til 125 000.", "Spores. Ingen utløpsdato
  registrert ennå.") — spec-en krever bare INNHOLDET (nærmeste nivå + gjenstående; at det
  spores uten dato), ikke ordrett tekst for disse (til forskjell fra tempolinjens og
  skjermleser-tekstens ordrette krav).

**Verifisering utført av meg:**
- `npm run lint` -- grønt, 0 feil.
- `npm test` -- grønt, 38/38 (30 eksisterende + 8 nye: 7 i `tests/norsk-format.test.ts`, 4 i
  `tests/domain/fly-premium.test.ts` — tellingen inkluderer også de edge-casene spec-en
  lister ordrett: 0, ett siffer, tre siffer, fire+ siffer, negativt tall for `formaterTall`;
  0 poeng, midt mellom nivåer, nøyaktig på et nivå, over 200 000 for
  `nermesteFlyPremiumNiva`).
- `npm run build` (med `DATABASE_URL`/`BETTER_AUTH_SECRET` satt lokalt) -- grønt;
  rutetabellen viser `/` som `ƒ` (dynamisk), uendret fra før historien. Bekreftet at
  `npm run build` uten disse miljøvariablene feiler IDENTISK på baseline-commiten (via
  `git stash`/build/`git stash pop`) — ikke en regresjon denne historien introduserte, bare
  et eksisterende krav om en ekte database ved build-tid (se Verification: `docker compose
  up --build`).
- `docker compose up --build -d` (reell build + start mot lokal Postgres), deretter
  `npx prisma migrate deploy` + seed. Logget inn som testbrukeren
  (`petter@eksempel.test`) via `POST /api/auth/sign-in/email` og hentet en session-cookie.
  Satte `BrukerKort`/`BrukerProfil` direkte i databasen (slettet igjen etter hver sjekk) for
  å bekrefte HELE edge-case-matrisen reelt med `curl GET /`:
  1. **Poeng over mål** (`bonuspoengIDag: 185000`, `poengmal: 180000`, begge
     Companion Ticket/Fly Premium-flagg sanne, begge kort valgt, `bonuspoengSiste12Mnd:
     80000`): rendret HTML viser baren klampet (`style="width:100%"`), mens både synlig
     tekst og `aria-label` viser de ekte, uklampede tallene (`"185 000 av 180 000 poeng"`);
     Fly Premium-kortet viser `"45 000 poeng igjen til 125 000."` (nøyaktig I/O-matrisens
     eksempel); Companion Ticket-kortet vises uten utløpsdato.
  2. **Kort fjernet etter at flagget ble lagret**: slettet `amex-elite`-raden fra
     `BrukerKort` mens `harCompanionTicket` fortsatt var `true` i databasen — Companion
     Ticket-kortet forsvant fra rendret HTML (re-sjekk mot ekte `BrukerKort` virker), Fly
     Premium-kortet (fortsatt gyldig kort) ble stående.
  3. **Ny bruker uten kjøp / ett kort, ingen tilleggsmål**: satte `poengmal: 180000`,
     `bonuspoengIDag: 62400`, begge CT/FP-flagg `false`, bare Amex Elite i `BrukerKort`:
     rendret HTML viser nøyaktig `"62 400"` / `"av 180 000 poeng"`, `aria-label="62 400 av
     180 000 poeng"` (ordrett AC-teksten), tempolinjen ordrett, og BARE
     Poengmål-mål-kortet (ingen Companion Ticket/Fly Premium-kort).
  Testbrukerens `BrukerKort`/`BrukerProfil`-rader ble slettet igjen etter verifiseringen, og
  `docker compose down` kjørt, slik at databasen står tilbake i samme tomme tilstand som før
  denne sesjonen.

**Ikke gjort:**
- Ingen flerreviewer-runde (`bmad-code-review` el.) kjørt mot diffen denne sesjonen —
  oppdraget var å implementere spec-en, ikke kjøre en full `bmad-build`-sykkel. Anbefales
  før historien settes til `done` i `sprint-status.yaml`.
- Skjermleser-opplesingen er bekreftet via den rendrede `aria-label`-attributten over
  `curl`, ikke med en levende skjermleser — samme grense spec-ens Verification-del selv
  aksepterer ("Akseptert testdekningshull").

## Spec Change Log

## Review Triage Log

Kjørt: 3 parallelle gjennomganger (blind-hunter, edge-case-hunter, verification-gap) mot
diffen, pluss egen uavhengig verifisering (lint/test/Docker) av orkestrator før og etter.

1. **[Orkestrator, funnet ved egen lesing av diffen]** `Hovedtallkort` og `Fremdriftsbar`
   hadde identisk `aria-label`-tekst på to søsken-`div`er i samme `<section>` — en
   skjermleser leser opp hovedtallet to ganger på rad. **Verdikt: patch.** Rettet ved å
   fjerne `aria-label`/`skjermleserTekst` fra `Hovedtallkort`s wrapper-`div`
   (`src/app/components/hovedtallkort.tsx`); `Fremdriftsbar` er nå eneste kilde til
   skjermleser-teksten. Bekreftet i Docker: kun én forekomst av
   `aria-label="62 400 av 180 000 poeng"` i rendret HTML.
2. **[blind-hunter]** `Fremdriftsbar`s to divide-by-null-guard'er i
   `beregnProsenter` (daværende navn: inline i komponenten) ga motstridende fallback ved
   `mal <= 0` — `prosentOverfort` falt til `100`, `prosentVentende` til `0`, altså en
   visuelt full bar mot en tekst som ville sagt "0 av 0 poeng". **Verdikt: patch** (selv om
   `mal <= 0` er praktisk uoppnåelig i dag — `lagreMal` i `oppsett/mal/handlinger.ts:51`
   avviser `poengmal < 1` — fordi `Fremdriftsbar` er bygget for gjenbruk i en fremtidig
   skjerm med andre garantier). Rettet til samme fallback (`0`) i begge grener.
3. **[blind-hunter]** `nermesteFlyPremiumNiva`s docstring sa "nærmeste, ikke-nådde" nivå,
   men koden (`<=`) returnerer det *allerede nådde* nivået ved eksakt treff, med
   `gjenstaende: 0` — i tråd med spec-ens eget eksempel, men docstringen motsier egen
   kode. **Verdikt: patch** (dokumentasjonsrettelse, ingen oppførselsendring). Docstring i
   `src/domain/fly-premium.ts` omskrevet til å beskrive faktisk oppførsel ved eksakt treff.
4. **[edge-case-hunter]** Gikk gjennom hele I/O & Edge-Case-matrisen og Boundaries linje for
   linje mot koden. **Verdikt: ingen nye funn** — alle rader stemte med allerede verifisert
   oppførsel (inkludert funn 1, som allerede var rettet da gjennomgangen kjørte).
5. **[verification-gap]** `Fremdriftsbar`s `ventende > 0`-grein (prosentutregning og
   skjermleser-klausul) hadde ingen automatisert test og ble heller ikke rørt av
   orkestratorens manuelle Docker-sjekker, siden `Hovedtallkort` alltid kaller den med
   `ventende={0}`. Reell risiko: klampe-matematikken (`100 - prosentOverfort`-grensen)
   kunne hatt en skjult feil som først hadde dukket opp når Epic 2/3 faktisk setter
   `ventende > 0`. **Verdikt: patch.** Matematikken flyttet til en eksportert, ren funksjon
   `beregnProsenter` i `src/app/components/fremdriftsbar.tsx`, og 6 nye tester lagt til i
   `tests/fremdriftsbar.test.ts` (inkl. `ventende > 0`-grenen, klamping når
   overfort+ventende > mal, og `mal = 0`-grenen). `npm test`: 44/44 grønt.
6. **[verification-gap]** Fly Premium-statuslinjens "nådd nivå"-grein i
   `src/app/(app)/page.tsx` (`gjenstaende === 0` → "Du har nådd X poeng.") var aldri
   rendret eller sjekket — orkestratorens Docker-sjekk brukte bare `gjenstaende > 0`.
   **Verdikt: verifisert manuelt, ingen kodeendring.** Ny Docker-testbruker med
   `bonuspoengSiste12Mnd: 200000` (eksakt på toppnivået) ga korrekt
   `"Du har nådd 200 000 poeng."`.
7. **[verification-gap]** Pekte på at spec-ens Implementation Notes-påstand om at
   `npm run build` feiler identisk på baseline-commiten uten `DATABASE_URL` (altså ikke en
   regresjon) bare var bekreftet av implementereren selv (`git stash`), ikke uavhengig.
   **Verdikt: no_change_needed** — orkestrator reproduserte selv den identiske feilen
   (`Mangler miljøvariabel DATABASE_URL` på `/meg`) uten `.env`-fil før review-runden
   startet; påstanden holder.

Alle 6 reelle funn er enten rettet eller uavhengig verifisert — ingen utsatt til
`deferred-work.md` denne runden.

## Verification

**Commands:**
- `npm run lint` -- expected: 0 feil.
- `npm run build` -- expected: bygger uten feil.
- `npm test` -- expected: eksisterende tester fortsatt grønt, pluss de nye.
- `docker compose up --build` -- expected: ingen migrering trengs; innlogget testbruker med
  fullført oppsett kan åpne `/` og se hovedtallet, tempolinjen og mål-kortene (kan bekreftes
  med `curl` siden dette er en ren Server Component-side, ikke en Server Action).

**Manual checks (if no CLI):**
- Logg inn med en bruker som har fullført oppsett, åpne Hjem, bekreft tallene og
  fremdriftsbaren visuelt.
- Skru på skjermleser (eller inspiser `aria-label` i devtools) og bekreft
  hovedtall-opplesingen.

**Akseptert testdekningshull:** AC-ens eksakte skjermleser-ordlyd ("62 400 av 180 000
poeng") har ingen automatisert test — prosjektet har ingen komponent-testinfrastruktur
(`@testing-library` el.) ennå, samme grense som Story 1.2/1.3/1.4/1.5 traff. Verifiseres bare
manuelt/via `curl` på den rendrede `aria-label`-attributten, ikke en levende skjermleser.

**Etter review-runden (se Review Triage Log), kjørt av orkestrator uavhengig:**
`npm run lint` 0 feil, `npm test` 44/44 grønt, `docker compose up --build` + testbrukere satt
opp direkte i databasen for fire scenarier: (1) begge kort + Fly Premium midt-nivå
(62 400/180 000, 80 000 → 125 000-nivå, 45 000 igjen) — ett `aria-label`-treff, ikke dobbelt;
(2) poeng over mål (200 000 av 180 000) — bar klampet til 100 % visuelt, all tekst
uklampet; (3) `BrukerKort` fjernet mens `harCompanionTicket`/`harFlyPremium` fortsatt er
`true` — begge mål-kort forsvinner korrekt, kun Poengmål vises; (4) `bonuspoengSiste12Mnd`
eksakt på toppnivået (200 000) — "Du har nådd 200 000 poeng." rendrer korrekt. Alle
testbrukere/-rader slettet etter sjekkene.
