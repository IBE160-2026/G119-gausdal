---
title: 'Satser og butikker som data'
type: 'feature'
created: '2026-12-02'
status: 'done'
baseline_commit: 'f778efb1c96470f8974df69225ab311e4373f2e2'
route: 'dispatch'
review_loop_iteration: 1
context: []
---

<frozen-after-approval reason="human-owned intent — do not modify unless human renegotiates">

## Intent

**Problem:** Regelmotoren (Story 2.2/2.3) trenger satser og butikker som data, ikke
hardkodet i `domain/` — en satsendring (f.eks. Mastercard Premium fra 15 til 16 poeng per
100 kr) skal ikke kreve kodeendring (SK-5). I dag finnes ingen `Sats`/`Butikk`-tabell.

**Approach:** Prisma-migrering med to nye tabeller (`Sats`, `Butikk`), seedet idempotent
(samme `upsert`-mønster som `KORT_SEED` i `prisma/seed.ts`) med de fem kjente satsene
(Amex Elite 20/100kr, Mastercard Premium 15/100kr NOK, Trumf-bonus 1%, Trippel-Trumf 3%,
Trumf-til-EuroBonus 13,5 poeng/krone) og de ni Trumf-butikkene. Ingen regelmotor bygges
her — bare data-laget 2.2/2.3 leser fra.

## Boundaries & Constraints

**Always:**
- Ingen sats-tall hardkodes i `src/domain/` — denne historien bygger bare data-laget.
- Hver `Sats`-rad som ikke er fullt kontrollert mot offisiell kilde (se
  `docs/verifiseringsliste.md`) har `verifisertDato: null` — det ER `[VERIFISER]`-
  markeringen, ikke en egen tekstkolonne.
- `Sats.verdi` er `Decimal` (Prisma, eksakt presisjon) — aldri `Float`, siden satser som
  1 % eller 13,5 ikke skal få flyttallsavrundingsfeil.
- Seed er idempotent (`upsert` på unik nøkkel), samme mønster som `KORT_SEED`.

**Never:**
- Ikke bygg regelmotoren (kortpoeng/Trumf-poeng-beregning) her — det er Story 2.2/2.3.
- Ikke les satser i `domain/` fra databasen direkte — `domain/` tar dem som argument
  (gjelder først når 2.2/2.3 bygges, men ingen kode her skal bryte dette heller).

## I/O & Edge-Case Matrix

| Scenario | Input / State | Expected Output / Behavior | Error Handling |
|---|---|---|---|
| Seed kjøres første gang | Tom `Sats`/`Butikk`-tabell | 5 Sats-rader + 9 Butikk-rader opprettet med riktige verdier | N/A |
| Seed kjøres på nytt (idempotent) | Radene finnes allerede | Samme rader oppdateres (`upsert`), ingen duplikater | N/A |
| Seed kjøres etter at en verdi er endret i `SATS_SEED`-konstanten | Container restartes | `upsert` skriver den NYE konstant-verdien til den eksisterende raden -- samme "seed er kilden til sannhet, re-asserteres ved hver oppstart"-mønster som `KORT_SEED` (`navn` overskrives også der på hver restart). SK-5 handler om å endre satsen i `seed.ts`-konstanten uten kodeendring i `domain/`, ikke om at en direkte, manuell databaseredigering skal overleve neste `docker compose up` | N/A |

</frozen-after-approval>

## Code Map

- `prisma/schema.prisma` -- nye modeller `Sats` (`id`, `kilde: String`,
  `poengtype: String` -- diskriminator: `"KORTPOENG"` | `"TRUMF_BONUS"` |
  `"TRUMF_BONUS_TRIPPEL"` | `"TRUMF_TIL_EUROBONUS"`, `verdi: Decimal` -- tolkning avhenger
  av `poengtype` (poeng per 100 kr for kortpoeng, Trumf-kroner per 100 kr for
  Trumf-bonus, poeng per Trumf-krone for konverteringen), `gyldigFra: DateTime`,
  `gyldigTil: DateTime?`, `kildeUrl: String?`, `verifisertDato: DateTime?`) og `Butikk`
  (`id`, `navn: String @unique`, `amexGodtas: Boolean`) -- AR-3, AR-4, FR-15, FR-23.
- `prisma/seed.ts` -- ny `SATS_SEED`/`BUTIKK_SEED` (eksportert, for test uten database) +
  `seedSatser()`/`seedButikker()`, kalt fra `main().then(seedKort).then(seedSatser)...`
  samme kjede-mønster som `seedKort`.
- `docs/vedlegg-satser.md` -- kilde for de eksakte verdiene (seksjon "Satser fra product
  brief" og "Trumf"): Amex Elite 20/100kr, Mastercard Premium 15/100kr NOK, Trumf-bonus
  1 %, Trippel-Trumf 3 %, 13,5 poeng/Trumf-krone.
- `docs/verifiseringsliste.md` -- punkt 1-5: ingen av disse fem er "bekreftet" (bare
  "delvis") -- alle seedede Sats-rader får derfor `verifisertDato: null`.
- `tests/prisma-seed-data.test.ts` (ny) -- importerer `SATS_SEED`/`BUTIKK_SEED` direkte
  (ingen database) og sjekker verdiene mot testtabellen i `docs/vedlegg-satser.md`.

## Tasks & Acceptance

**Execution:**
- [x] `prisma/schema.prisma` -- legg til `Sats`/`Butikk`-modellene -- AR-3, AR-4, FR-15,
  FR-23.
- [x] Prisma-migrering (`npx prisma migrate dev --name legg_til_sats_og_butikk`) -- AR-3.
- [x] `prisma/seed.ts` -- `SATS_SEED`/`BUTIKK_SEED` + `seedSatser()`/`seedButikker()` --
  FR-15, FR-23.
- [x] `tests/prisma-seed-data.test.ts` (ny) -- bekreft alle 5 satsverdier og alle 9
  butikknavn + `amexGodtas` mot `docs/vedlegg-satser.md` -- FR-15, FR-23.

**Acceptance Criteria:**
- Given `Sats`/`Butikk` ikke fantes, when historien er ferdig, then de er opprettet via
  Prisma-migrering og `Sats` har kilde/poengtype/verdi/gyldig fra-til/kilde-URL/verifisert
  dato (AR-3, AR-4, FR-15).
- Given seed kjøres, when jeg ser i databasen, then satsene er nøyaktig Amex Elite
  20/100kr, Mastercard Premium 15/100kr (NOK), Trumf 1 % (3 % Trippel-Trumf), 13,5
  poeng/Trumf-krone, og de ni Trumf-butikkene ligger i `Butikk` med `amexGodtas` (FR-23).
  **Rettet etter review (se Spec Change Log):** fire av fem Sats-rader har
  `verifisertDato: null` (Amex Elite, Mastercard Premium, Trumf-bonus, Trippel-Trumf —
  alle "delvis bekreftet" eller "gjenstår" i `docs/verifiseringsliste.md`). Trumf-til-
  EuroBonus-raden (13,5 poeng/krone) har derimot `verifisertDato` satt til en faktisk dato
  (ikke `null`), siden `docs/verifiseringsliste.md`s Status-seksjon merker nøyaktig denne
  ("Punkt 4") som ubetinget **"bekreftet"** — ikke "delvis" som de andre.
- Given en sats-verdi endres i `SATS_SEED`-konstanten (ikke i `domain/`-kode) og appen
  restartes, when seed kjører på nytt, then den nye verdien lagres uten at noe i
  `domain/` måtte endres (SK-5) -- selve lesingen av satser inn i en beregning bygges
  først i 2.2/2.3; denne historien verifiserer bare at ingen sats-tall finnes i
  `domain/`.

## Implementation Notes

Implementert direkte (ingen dispatch til egen agent).

**Endrede/nye filer:** `prisma/schema.prisma` (`Sats`/`Butikk`-modeller, `@@unique([kilde,
poengtype])` på `Sats` siden ingen enkelt felt er unikt -- to kort kan begge ha
`poengtype: "KORTPOENG"` med forskjellig `kilde`), `prisma/migrations/
20261202135653_legg_til_sats_og_butikk/` (ny migrering), `prisma/seed.ts`
(`SATS_SEED`/`BUTIKK_SEED`, `seedSatser()`/`seedButikker()`, kjedet inn i
`main().then(seedKort).then(seedSatser).then(seedButikker)`), `tests/
prisma-seed-data.test.ts` (ny).

**Verdivalg (ingen av disse står eksplisitt i spec-teksten, så dokumentert her):**
- `gyldigFra` satt til `2026-11-17` for alle fem satsene -- datoen skjermbildene/
  kontrollene i `docs/vedlegg-satser.md` er fra.
- `kildeUrl`: `https://www.saseurobonusmastercard.no` for Mastercard Premium og
  `https://www.trumf.no` for de tre Trumf-satsene (domenene er navngitt i vedlegget);
  `null` for Amex Elite (ingen domene oppgitt der, bare EuroBonus-historikk-skjermbilde).
- `Butikk.amexGodtas: true` på alle ni -- følger den generelle regelen i
  `docs/vedlegg-satser.md` ("American Express godtas i alle NorgesGruppen- og
  Coop-butikker") siden alle ni er NorgesGruppen-kjeder. Selve punktet er likevel
  uverifisert (`docs/verifiseringsliste.md` punkt 6, "gjenstår") -- flagget som åpent punkt
  under, ikke noe jeg har avgjort som fasit.

**Overraskelse / fiks utover Code Map:** et statisk `import { db } from '../src/app/db'`
i toppen av `prisma/seed.ts` ville kjørt `src/app/config.ts`s miljøvariabel-validering
(kaster uten `DATABASE_URL`/`BETTER_AUTH_SECRET`) bare av å importere `SATS_SEED`/
`BUTIKK_SEED` -- altså akkurat det testen (og AD-11: "npm test skal kjøre uten nøkler og
uten nettverk") skal unngå. Fikset med (1) en lazy `hentDb()`-helper (dynamisk
`import('../src/app/db')` inni hver seed-funksjon i stedet for statisk import i toppen) og
(2) en `erHovedmodul`-vakt (`path.resolve(process.argv[1]) === fileURLToPath(import.meta
.url)`) rundt kjøre-kjeden i bunnen, så selve seed-kjøringen bare skjer når filen kjøres
som skript (`tsx prisma/seed.ts`), ikke av å importeres. Verifisert at dette ikke endret
kjøretidsoppførsel (se Verification under).

## Spec Change Log

**[Etter review, orkestrator]** AC-en for "seed kjøres"-scenarioet sa feilaktig at "hver
Sats-rad har `verifisertDato: null` siden ingen er fullt bekreftet" — dette var MIN egen
feil i spec-teksten, ikke en kodefeil. `docs/verifiseringsliste.md`s Status-seksjon merker
"Punkt 4" (Trumf-til-EuroBonus, 13,5 poeng/krone) som ubetinget "bekreftet" (ikke
"delvis" som punkt 2/5) — en reell skjermbilde-bekreftet verdi. Amendert AC-en til å
reflektere dette korrekt (fire av fem rader `null`, Trumf-til-EuroBonus-raden
`verifisertDato` satt). **KEEP:** resten av spec-en (skjema, migrering, de fire andre
radene, test-strukturen) var korrekt og skal bevares uendret — bare denne ene radens
`verifisertDato`/`kildeUrl`-verdi og den tilhørende testen trenger en kodeendring (sendt
som del av patch-rundaen i Review Triage Log under, ikke en full step-03-re-derivering,
siden resten av koden allerede var riktig).

## Review Triage Log

Kjørt: 3 parallelle gjennomganger (blind-hunter: 9 funn, edge-case-hunter: 3 funn,
verification-gap: 1 funn) mot diffen (etter 5 mislykkede lanseringer pga.
infrastrukturfeil — ikke innholdsrelatert), pluss orkestratorens egen uavhengige
verifisering (lint/tsc/test/Docker) før review.

1. **[verification-gap+blind-hunter+edge-case-hunter, samme rotårsak]** Den nye
   `erHovedmodul`-vakten ("kjør bare seed-kjeden når filen kjøres som skript") har INGEN
   automatisert test. **Verifisert konkret av verification-gap:** brøt vakten med
   vilje, kjørte `npx prisma db seed` — exit 0, INGEN feilmelding, ingenting seedet;
   kjørte `npm test` på samme ødelagte fil — fortsatt 58/58 grønt. En fremtidig regresjon
   her ville stoppe HELE appens oppstart-seeding (testbruker, Kort, Sats, Butikk) helt
   stille, uten at noe fanger det. **Verdikt: high** (kritisk oppstartsmekanisme, null
   testdekning, konkret demonstrert stille feilmodus). **Rute: patch** — legg til en
   subprocess-basert regresjonstest (spawn `tsx prisma/seed.ts` med ugyldig
   `DATABASE_URL`, bekreft at prosessen FAKTISK prøver en databasetilkobling i stedet for
   å avslutte stille) + en `console.warn` i en ny `else`-grein når `erHovedmodul` er usann.
2. **[edge-case-hunter]** `.finally()`-blokken kaller `hentDb()` på nytt uavhengig av
   `main()`s egen `hentDb()`-kall — hvis det første kallet feiler (manglende
   `DATABASE_URL`), feiler det andre kallet i `.finally()` også, og denne andre feilen er
   ikke fanget noe sted — kan gi en uventet "unhandled rejection"-krasj som overskygger
   den rene "Seed feilet"-loggingen. **Verdikt: low/medium, triviell fix.** **Rute:
   patch** — hent `db` én gang og gjenbruk referansen, i stedet for å kalle `hentDb()` på
   nytt i `.finally()`.
3. **[edge-case-hunter]** `verifisertDato: null` satt på Trumf-til-EuroBonus-raden
   (13,5 poeng/krone), men `docs/verifiseringsliste.md`s Status-seksjon merker nøyaktig
   denne satsen ("Punkt 4") som ubetinget "bekreftet" — til forskjell fra punkt 2/5 som er
   "delvis bekreftet". **Verifisert selv:** lest `docs/verifiseringsliste.md` linje 7 på
   nytt — bekreftet, dette er MIN EGEN feil i spec-ens AC-tekst (se Spec Change Log over),
   ikke en kodefeil. **Verdikt: høy presisjon påkrevd — spec-feil.** **Rute: bad_spec
   (spec amendert over), kodefiksen håndtert som en liten, kontrollert patch** (bare denne
   ene radens `verifisertDato`/`kildeUrl` + tilhørende test — ingen full
   step-03-re-derivering, siden resten av koden allerede var korrekt per KEEP-notatet).
4. **[blind-hunter]** Testene dekker `poengtype`/`verdi`/`verifisertDato` for hver sats,
   men aldri `kildeUrl`/`gyldigFra` — nøyaktig de verdiene Implementation Notes selv
   kaller "ikke eksplisitt diktert av spec-en", altså de mest sannsynlige til å regrediere
   stille. **Verdikt: low, triviell fix.** **Rute: patch** — legg til assertions for
   `kildeUrl` og `gyldigFra` på alle fem rader.
5. **[blind-hunter]** Amex Elites `kildeUrl` er `null`, men
   `docs/verifiseringsliste.md` punkt 2 navngir faktisk en sjekk-URL
   ("americanexpress.com/no (SAS Elite) eller sas.no"). **Verdikt: low, triviell fix.**
   **Rute: patch** — sett en `kildeUrl` for Amex Elite-raden.
6. **[blind-hunter]** `Sats.verdi` er `Decimal` uten eksplisitt `@db.Decimal(p,s)` —
   migreringen viser `DECIMAL(65,30)` (Prisma-standard), uvanlig bred presisjon for
   prosentsatser/poengrater uten at det er begrunnet noe sted. **Verdikt: low, triviell
   fix** (Postgres' `NUMERIC`-lagring er variabel-lengde, så dette er ikke et reelt
   lagringsproblem — bare en selvdokumentasjons-forbedring). **Rute: patch** — legg til
   `@db.Decimal(10, 4)` og regenerer migreringen (den er ikke committet til git ennå).
7. **[blind-hunter]** Satsendringer overskriver i stedet for å versjoneres — i spenning
   med at `Sats` har `gyldigFra`/`gyldigTil` som ser ut til å støtte flere tidsavgrensede
   rate-perioder. Hvis en regelmotor (2.2/2.3/2.6) senere skal beregne poeng for et GAMMELT
   kjøp på nytt, ville den bruke DAGENS sats, ikke satsen som gjaldt den gangen.
   **Verdikt: medium, men et fremtidig design-spørsmål for 2.2/2.3/2.6, ikke noe denne
   historien (som ikke bygger regelmotoren) kan eller bør løse ennå** — løsningen
   avhenger av hvordan 2.2/2.3 faktisk kommer til å lese Sats, ukjent i dag. **Rute:
   defer.**
8. **[blind-hunter]** `Butikk` har ingen `kildeUrl`/`verifisertDato`-ekvivalent, selv om
   `amexGodtas` er eksplisitt uverifisert (kun i en kodekommentar, ikke i spørrbar data).
   **Verifisert selv:** AR-4 definerer verifiseringsfeltene eksplisitt for `Sats`, ikke
   for `Butikk` — epics.mds egen AC for Butikk krever bare `amexGodtas`-feltet. **Verdikt:
   low, matcher eksisterende, eksplisitt kravavgrensning.** **Rute: defer.**
9. **[blind-hunter]** `poengtype` er en ren `String` uten database-enum/CHECK-constraint
   — en fremtidig skrivefeil (f.eks. `"KORTPOEN"`) ville blitt lagret uten varsel.
   **Verdikt: low, fremtidig herding** (ingen kode leser `poengtype` ennå — det bygges
   først i 2.2/2.3). **Rute: defer.**
10. **[blind-hunter]** Ingen `$transaction` rundt de enkeltvise `upsert`-kallene i
    `seedSatser()`/`seedButikker()`. **Verifisert selv:** identisk, uendret mønster i
    `seedKort()` (allerede i prosjektet før denne historien). **Verdikt: low,
    pre-eksisterende mønster.** **Rute: defer.**
11. **[blind-hunter]** Bare Mastercard Premiums NOK-variant (15/100kr) er modellert; de to
    andre variantene (20 i utlandet, 25 på flybilletter) er ikke nevnt som et bevisst
    utelatt punkt. **Verifisert selv:** spec-ens Intent (innenfor
    `<frozen-after-approval>`) sier eksplisitt "Mastercard Premium 15/100kr NOK" — matcher
    epics.mds egen AC-tekst ordrett ("15 per 100 kr (NOK)"). **Verdikt: false** — dette er
    ikke en uteglemt detalj, men eksplisitt, allerede godkjent omfangsavgrensning.

## Verification

**Commands (alle kjørt, grønt):**
- `npm run lint` -- 0 feil.
- `npx tsc --noEmit` -- 0 feil.
- `npm test` (med `DATABASE_URL`/`BETTER_AUTH_SECRET` eksplisitt fjernet fra miljøet, for å
  bevise "ingen database") -- 58/58 grønt (49 eksisterende + 9 nye i
  `tests/prisma-seed-data.test.ts`).
- `docker compose up --build` -- migrering (`20261202135653_legg_til_sats_og_butikk`)
  rapportert "No pending migrations to apply" (allerede kjørt via `prisma migrate dev` fra
  host mot samme database/volum), seed logget "satskatalogen ... er oppdatert" og
  "butikkatalogen ... er oppdatert". `docker compose exec db psql -c "select * from
  sats"` / `"select * from butikk"` viste nøyaktig 5 Sats-rader og 9 Butikk-rader med
  forventede verdier.

**Manuelt bekreftet utover kommandoene:**
- Idempotens: kjørte `tsx prisma/seed.ts` to ganger på rad -- fortsatt 5/9 rader, ingen
  duplikater.
- SK-5-scenarioet fra I/O-matrisen: endret `SATS_SEED`s Mastercard Premium-verdi
  midlertidig fra 15 til 16 i koden, kjørte seed på nytt -- databaseraden ble oppdatert
  til 16 (fortsatt bare 5 rader, ingen ny rad), deretter tilbakestilt til 15 og re-seedet.
  Bekrefter "ny konstant-verdi overskriver eksisterende rad" uten kodeendring i
  `domain/`.

**Ikke gjort / risiko:**
- `Butikk.amexGodtas: true` på alle ni butikker er en rimelig tolkning av den generelle
  regelen i vedlegget, men selve punktet (`docs/verifiseringsliste.md` punkt 6) er
  fortsatt uverifisert -- bør kontrolleres av Anneli før regelmotoren (2.2/2.3) bruker
  dette til noe brukervendt.
- `kildeUrl` er delvis `null` (Amex Elite) siden ingen domenenavn er oppgitt i
  vedlegget for den satsen -- ikke en feil, bare ufullstendig kildedata (matcher
  `verifisertDato: null`-mønsteret for alle fem).

**Akseptert testdekningshull (bekreftet av orkestrator):** ingen av I/O-matrisens tre
rader (seed første gang, idempotens, SK-5-scenarioet) har en dedikert automatisert test av
selve DATABASE-skrivingen — bare `SATS_SEED`/`BUTIKK_SEED`-konstantene er testet uten
database (AD-11). Samme allerede aksepterte grense som seed-idempotens for `KORT_SEED` ble
utsatt for i Story 1.3s `deferred-work.md` (databasemocking i tester finnes bevisst ikke).
Orkestrator bekreftet selv uavhengig i en fersk `docker compose down && up --build`: 5/9
rader med riktige verdier og `verifisertDato: null`, idempotent (ingen duplikater ved
reseed), og at brukerens egne data (`petter@eksempel.test`, `anneli.ga@icloud.com`)
overlevde uendret.

**Etter patch-runden (orkestrator, uavhengig):** `npm run lint`/`tsc --noEmit` 0 feil,
`npm test` (uten `DATABASE_URL`/`BETTER_AUTH_SECRET`) 59/59 grønt (inkludert den nye
subprocess-testen for `erHovedmodul`-vakten). Fersk `docker compose up --build`:
`\d sats` viser `verdi numeric(10,4)` (ikke lenger `(65,30)`); `select * from sats` viser
nøyaktig den ene `TRUMF_TIL_EUROBONUS`-raden med `verifisertDato` satt og de fire andre
med `null`, og Amex Elite har nå `kildeUrl`.
