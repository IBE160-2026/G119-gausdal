---
title: 'Registrere kjøp med skjema og se poengfordelingen'
type: 'feature'
created: '2026-12-02'
status: 'done'
baseline_commit: '741546f5158bac251b5294de81c0d9478353a04d'
route: 'dispatch'
review_loop_iteration: 0
context: []
---

<frozen-after-approval reason="human-owned intent — do not modify unless human renegotiates">

## Intent

**Problem:** Ingen vei finnes til å faktisk registrere et kjøp. `domain/`s regelmotorer
(Story 2.2/2.3) og satsene (Story 2.1) finnes, men ingenting lagrer et kjøp eller viser
poengfordelingen.

**Approach:** Ny, frittstående rute `/registrer-kjop` (utenfor `(app)`-rutegruppen, fast
primærknapp som `/oppsett` -- UX-DR3 sier registrering erstatter fanelinjen med fast
knapp), nådd via en "Registrer kjøp"-knapp på Hjem og Kjøp. Skjema: beløp (kr, komma,
UX-DR15), butikk (de ni Trumf-butikkene som raske valg + "Annen butikk" med fritekst),
kort (radioknapper hvis bruker har to, forhåndsvalgt hvis bare ett), dato, og en
Trippel-Trumf-avkrysning som bare er aktiv når datoen er en torsdag
(`domain/trumf.ts`s `erTorsdag`). Ved lagring: server-handling slår opp aktive `Sats`
(kort-sats for valgt kort, Trumf-sats for vanlig/Trippel) og `Butikk` (match på navn),
kaller `beregnKortpoeng`/`beregnTrumfBonusOre`/`beregnTrumfPoeng` (gjenbrukt uendret fra
Story 2.2/2.3), og lagrer `Kjop` + to `Poengtransaksjon`-rader (KORT, TRUMF) i én
databasetransaksjon (AR-6). Etter lagring: Poengfordeling-skjerm (rader per kilde + sum,
"ca." på Trumf, UX-DR9/UX-DR14). Hjem oppdateres til å summere lagrede KORT-
Poengtransaksjoner inn i «poeng nå» (startverdi + sum).

## Boundaries & Constraints

**Always:**
- Beløp er alltid NOK, øre internt (AD-5) -- ingen valutafelt i dette skjemaet (v1 regner
  bare NOK; "andre valutaer får forklaring" gjelder fritekst-flyten i Epic 6, ikke dette
  manuelle skjemaet).
- Butikk-feltet: ni raske valg (nøyaktig `Butikk.navn`-strengene) + "Annen butikk"
  (fritekst). Serveren slår alltid opp `db.butikk.findUnique({ where: { navn } })`
  uavhengig av hvilken vei navnet kom fra -- stoler ikke på klienten for
  Trumf-berettigelse (samme "server re-sjekker alltid"-mønster som Companion
  Ticket/Fly Premium i Story 1.6).
- `Poengtransaksjon` lagres ALLTID med to rader per kjøp (KORT og TRUMF), selv når
  Trumf-delen er 0 (butikk utenfor de ni) -- AR-6s "per kjøp og kilde" har ingen unntak,
  og Epic 3 (overført/ventende) summerer alltid lagrede transaksjoner, aldri en ny
  beregning.
- `Poengtransaksjon.satsId` er `null` spesifikt når Trumf-bonusen ble tvunget til 0 pga.
  butikk utenfor de ni (ingen sats ble faktisk brukt) -- ellers settes den alltid til
  raden som faktisk ble brukt.
- Trippel-Trumf-avkrysningen er deaktivert (ikke bare validert server-side) når
  kjøpsdatoen ikke er en torsdag, med forklaringen «Trippel-Trumf gjelder bare
  torsdager.» (EXPERIENCE.md).
- `/registrer-kjop` krever fullført oppsett (samme sjekk som `(app)/layout.tsx`) --
  trekkes ut til en delt `krevFullfortOppsett()`-hjelper i `krev-sesjon.ts` gjenbrukt av
  begge stedene, i stedet for å duplisere sjekken.
- Hjems «poeng nå» = `bonuspoengIDag` (startverdi) + SUM(brukerens KORT-
  Poengtransaksjon.poeng). Trumf-poeng telles IKKE inn i «poeng nå» ennå (bare
  OVERFØRTE Trumf-poeng skal telle, og det skillet bygges i Epic 3) -- de vises bare i
  Poengfordelingen rett etter lagring.

**Never:**
- Ikke bygg kjøpslisten (Kjøp-fanens visning av alle kjøp) -- det er Story 2.5. Legg bare
  til en "Registrer kjøp"-knapp på dagens Kjøp-plassholder.
- Ikke bygg rediger/slett-kjøp -- Story 2.6.
- Ikke bygg et eget bunnark/modal-komponent -- native `<select>`/radioknapper med samme
  funksjon (velg fra liste, fritekst-alternativ) er tilgjengelige ut av boksen og unngår å
  innføre en helt ny UI-primitiv for denne ene historien.
- Ikke la `domain/` gjøre databaseoppslag -- all Sats/Butikk-henting skjer i
  `handlinger.ts`, `domain/kortpoeng.ts`/`domain/trumf.ts` gjenbrukes helt uendret.

## I/O & Edge-Case Matrix

| Scenario | Input / State | Expected Output / Behavior | Error Handling |
|---|---|---|---|
| Gyldig kjøp, Trumf-butikk, vanlig dag | 450 kr, KIWI, Amex Elite, onsdag | `Kjop` + 2 `Poengtransaksjon` lagret; Poengfordeling viser 90 kort-poeng, ca. 60 Trumf-poeng, sum 150 | N/A |
| Gyldig kjøp, Trippel-Trumf-torsdag | 450 kr, KIWI, Mastercard Premium, torsdag, avkrysset | Trumf-bonus 3 %; Poengfordeling viser 67 kort-poeng, ca. 182 Trumf-poeng | N/A |
| Butikk utenfor de ni | "Annen butikk" + "Rema 1000" | Kortpoeng regnes, Trumf-del er 0, melding «Denne butikken gir ikke Trumf-poeng i appen ennå.» | N/A |
| Kjøpsdato er ikke torsdag | Avkrysningsboksen for Trippel-Trumf | Deaktivert, forklaring «Trippel-Trumf gjelder bare torsdager.» | N/A |
| Bruker har ett kort | Skjemaet åpnes | Bare det kortet vises (ingen radioknapper å velge mellom) | N/A |
| Ugyldig beløp (tekst/negativt) | f.eks. "abc" eller "-50" | Feltfeil, ingenting lagret | Samme mønster som `oppsett/mal/handlinger.ts` |
| Hjem etter lagring | Besøk Hjem | «poeng nå» = startverdi + sum av lagrede kortpoeng | N/A |

</frozen-after-approval>

## Code Map

- `prisma/schema.prisma` -- nye modeller: `Kjop` (`id`, `brukerId` → `User` Cascade,
  `belopOre: Int`, `butikk: String`, `kortId` → `Kort` (uendret mønster, ingen
  `onDelete`), `kjopsdato: DateTime`, `trippelTrumf: Boolean`, `createdAt`) og
  `Poengtransaksjon` (`id`, `kjopId` → `Kjop` Cascade, `kilde: String` ["KORT"|"TRUMF"],
  `poeng: Int`, `satsId` → `Sats`? SetNull, `trumfKronerOre: Int?`) -- AR-6.
- `src/app/krev-sesjon.ts` -- ny `krevFullfortOppsett()`: samme BrukerProfil/poengmal-
  sjekk+redirect som `(app)/layout.tsx` i dag, flyttet hit for gjenbruk.
- `src/app/(app)/layout.tsx` -- bruk `krevFullfortOppsett()` i stedet for inline-logikk
  (ren refaktorering, uendret oppførsel).
- `src/app/registrer-kjop/page.tsx` (ny) -- frittstående rute (`skall-innhold--med-
  knapp-fast`, samme mønster som `oppsett/page.tsx`), `krevFullfortOppsett()`, henter
  `BrukerKort` (hvilke kort kan velges) + `Butikk.findMany()` (de ni valgene).
- `src/app/registrer-kjop/registrer-kjop-form.tsx` (ny, client) -- beløp
  (`parserKronerTilOre` fra `oppsett/tall.ts`, gjenbrukt), butikk-valg (`<select>` + "Annen
  butikk"-fritekst), kort (radioknapper/forhåndsvalgt), dato (`<input type="date">`),
  Trippel-Trumf-avkrysning (deaktivert med `domain/trumf.ts`s `erTorsdag` på klienten for
  umiddelbar tilbakemelding -- server re-validerer).
- `src/app/registrer-kjop/handlinger.ts` (ny) -- `lagreKjop()`: validerer, slår opp aktiv
  `Sats` for valgt kort (`poengtype: "KORTPOENG"`) og Trumf
  (`TRUMF_BONUS`/`TRUMF_BONUS_TRIPPEL` avhengig av avkrysning+`erTorsdag`), slår opp
  `Butikk` på navn, kaller `beregnKortpoeng`/`beregnTrumfBonusOre`/`beregnTrumfPoeng`
  (importert uendret fra `domain/kortpoeng.ts`/`domain/trumf.ts`), lagrer `Kjop`+2
  `Poengtransaksjon` i `db.$transaction`.
- `src/app/components/poengfordeling.tsx` (ny) -- rad per kilde (kort, Trumf) + sum,
  "ca." foran Trumf-tallet (UX-DR9/UX-DR14), vist etter vellykket lagring (på
  `registrer-kjop`-siden selv, ikke en egen rute).
- `src/app/(app)/page.tsx` -- hent `Poengtransaksjon`-sum (kilde="KORT") for bruker, legg
  til `bonuspoengIDag`; ny "Registrer kjøp"-lenke til `/registrer-kjop`.
- `src/app/(app)/kjop/page.tsx` -- bytt plassholder-teksten med en "Registrer
  kjøp"-lenke (selve kjøpslisten er Story 2.5).
- `src/domain/kortpoeng.ts`, `src/domain/trumf.ts` -- gjenbrukes helt uendret (ingen
  endring).
- `tests/registrer-kjop-handlinger.test.ts` (ny, hvis mulig uten database) ELLER manuell
  Docker-verifisering -- se Verification.

## Tasks & Acceptance

**Execution:**
- [x] `prisma/schema.prisma` + migrering -- `Kjop`/`Poengtransaksjon` -- AR-6.
- [x] `src/app/krev-sesjon.ts` -- `krevFullfortOppsett()`, brukt av `(app)/layout.tsx` --
  refaktorering.
- [x] `src/app/registrer-kjop/{page,registrer-kjop-form,handlinger}.tsx/.ts` (nye) --
  FR-8, FR-12, UX-DR12, UX-DR15.
- [x] `src/app/components/poengfordeling.tsx` (ny) -- FR-16, UX-DR9, UX-DR14.
- [x] `src/app/(app)/page.tsx` -- summer kortpoeng inn i «poeng nå» + "Registrer
  kjøp"-lenke -- AR-6.
- [x] `src/app/(app)/kjop/page.tsx` -- "Registrer kjøp"-lenke.

**Acceptance Criteria:**
- Given jeg er på Registrer kjøp, when jeg fyller inn gyldig beløp/butikk/kort/dato og
  lagrer, then `Kjop` + to `Poengtransaksjon` lagres i én transaksjon med riktig
  `sats_id`, og jeg ser Poengfordelingen med rader per kilde og sum (FR-8, FR-16, AR-6).
- Given kjøpsdatoen ikke er en torsdag, when jeg ser Trippel-Trumf-avkrysningen, then den
  er deaktivert med forklaring (FR-12).
- Given en butikk utenfor de ni, when jeg lagrer, then kortpoeng regnes og jeg ser
  forklaringen om at Trumf-poeng ikke gis (UX-DR12).
- Given jeg har ett kort, when jeg åpner skjemaet, then bare det kortet vises.
- Given et kjøp er lagret, when jeg besøker Hjem, then «poeng nå» inkluderer de nye
  kortpoengene.

## Review Triage Log

Kjørt: 3 parallelle gjennomganger (blind-hunter: 11 funn, edge-case-hunter: 5 funn,
verification-gap: 2 funn) mot diffen, pluss orkestratorens egen uavhengige verifisering
(lint/tsc/124 tester/Docker — flere rader fra testtabellen enn implementererens egen
sjekk) før review.

1. **[blind-hunter]** `Kjop.brukerId`/`Poengtransaksjon.kjopId` hadde ingen indeks —
   bryter skjemaets eget etablerte mønster (`Session.userId`/`Account.userId` har
   `@@index`, `BrukerKort.brukerId` er ledende felt i et `@@unique`). Brukt på hver
   Hjem-sidevisning. **Verifisert selv:** bekreftet ved å lese `schema.prisma` at ingen
   annen `brukerId`-kolonne er helt uindeksert. **Verdikt: medium** (ytelse ved vekst,
   reelt mønsterbrudd). **Rute: patch** — `@@index([brukerId])`/`@@index([kjopId])`,
   migrering regenerert rent (ikke committet ennå).
2. **[blind-hunter]** "Annen butikk"-fritekst ble matchet case-sensitivt — "kiwi" i
   stedet for "KIWI" tapte Trumf-poeng stille. **Verdikt: medium, triviell fix.** **Rute:
   patch** — case-insensitivt oppslag. Bekreftet selv i Docker med en fersk testbruker.
3. **[blind-hunter]** Ingen lengdegrense på fritekst-butikknavnet. **Verdikt: low,
   triviell fix.** **Rute: patch** — `maxLength` + serverside-grense på 100 tegn.
4. **[blind-hunter]** Ingen sperre mot fremtidsdaterte kjøp — ville tellt inn i Hjems
   "poeng nå" før kjøpet faktisk skjedde, i spenning med NFR-8. **Verdikt: medium,
   triviell fix.** **Rute: patch** — klient-`max` + serverside-avvisning. Bekreftet selv
   i Docker.
5. **[blind-hunter]** Komma-desimal beløp (UX-DR15) var ikke testet gjennom `lagreKjop`
   selv om funksjonen støtter det. **Verdikt: low, triviell.** **Rute: patch** — ny test.
6. **[blind-hunter]** Uforklart "magisk" `true`-argument til `beregnTrumfBonusOre`.
   **Verdikt: low, triviell.** **Rute: patch** — kommentar lagt til.
7. **[blind-hunter]** Mangler kort-sats-oppslag ga `feil.generell`, ikke `feil.kort`.
   **Verdikt: low, triviell, fremtidsrettet** (uoppnåelig i dag med bare to kjente
   korttyper). **Rute: patch.**
8. **[blind-hunter]** `DATO_FORMAT`-regex duplisert i to filer. **Verdikt: low,
   triviell.** **Rute: patch** — delt i en ny `dato-format.ts` (kan ikke ligge i
   `handlinger.ts` siden `'use server'`-filer bare kan eksportere async-funksjoner).
9. **[blind-hunter]** Ingen "registrer et nytt kjøp"-knapp etter lagring. **Verdikt:
   false/utenfor omfang** — ikke krevd av noen frosset AC, en funksjonsønske, ikke en
   mangel. **Avvist.**
10. **[blind-hunter]** Ingen "Lagrer…"-tekst på knappen under innsending. **Verdikt:
    false** — matcher det eksisterende, uendrede mønsteret i ALLE andre skjemaer i appen
    (oppsett, mål, saldo, passord) — ingen av dem endrer knappeteksten under venting.
    **Avvist.**
11. **[blind-hunter]** "Døde" `name`-attributter på feltene. **Verdikt: false** — brukes
    ikke av `FormData`, men er fortsatt nyttige for nettleserens autofyll/
    tilgjengelighet selv i et kontrollert skjema. **Avvist.**
12. **[verification-gap]** Hjems nye poeng-sum-aggregering hadde ingen automatisert test.
    **Verdikt: medium** (direkte en AC, null dekning). **Rute: patch** — ny
    `tests/hjem-page.test.ts`.
13. **[verification-gap]** `Poengfordeling`s "ca."/"0 poeng"-grener hadde ingen
    automatisert test. **Verdikt: medium.** **Rute: patch** — ny
    `tests/poengfordeling.test.ts`.
14. **[edge-case-hunter]** `BrukerKort`-medlemskap re-sjekkes ikke inni selve
    `$transaction` (kappløp mot en samtidig `/oppsett`-lagring). **Verdikt: low,
    pre-eksisterende mønster.** **Rute: defer** (samme som Story 1.4/1.7s identiske funn).
15. **[edge-case-hunter]** `input.trippelTrumf` koertes ikke til `Boolean`. **Verdikt:
    low, matcher codebase-bredt mønster** (ingen annen Server Action gjør dette heller).
    **Rute: defer.**
16. **[edge-case-hunter]** `registrer-kjop/page.tsx`s `Promise.all` har ingen try/catch.
    **Verdikt: low, pre-eksisterende mønster** (identisk `(app)/page.tsx` siden Story
    1.6). **Rute: defer.**
17. **[edge-case-hunter]** `(app)/page.tsx`s nye `aggregate`-kall har ingen egen
    try/catch. **Verdikt: low, samme pre-eksisterende mønster som #16.** **Rute: defer.**
18. **[edge-case-hunter]** `Poengfordeling` viste "ca. 0 poeng" når `trumfStottet` var
    sann men `trumfPoeng` rundet ned til nøyaktig 0 — antydet en ikke-eksisterende
    usikker, ikke-null bonus. **Verdikt: low, triviell fix.** **Rute: patch** — "ca."
    vises nå bare når `trumfPoeng > 0`. Bekreftet selv i Docker med en 1-krone-handel
    (kortpoeng 0, trumfPoeng 0, trumfStottet true).

Mindre presisering i egen regi: spec-ens Verification-seksjon sa "10 tester" for
`tests/registrer-kjop-handlinger.test.ts`, men filen har (etter patch-rundens nye
komma-desimal-test) 12 `it()`-blokker — rettet tallet under.

## Implementation Notes

- **Sats.kilde ↔ Kort-mapping:** `Sats.kilde` ("SAS Amex Elite"/"SAS Mastercard Premium",
  se `SATS_SEED`) matcher ikke `Kort.kode`/`navn` 1:1. `handlinger.ts` løser dette med en
  eksplisitt `KORT_KODE_TIL_SATS_KILDE`-oppslagstabell, samme hardkodet-kode-mønster som
  `AMEX_ELITE_KODE`/`MASTERCARD_PREMIUM_KODE` brukt i `(app)/page.tsx` og
  `oppsett/mal/handlinger.ts`.
- **`Poengtransaksjon.satsId` på TRUMF-raden:** Trumf-poeng regnes fra TO satser
  (`TRUMF_BONUS`/`TRUMF_BONUS_TRIPPEL` for prosentsatsen + `TRUMF_TIL_EUROBONUS` for
  Trumf-krone→poeng-omregningen). `satsId` peker på `TRUMF_BONUS`/`_TRIPPEL`-raden (den
  som faktisk varierer per kjøp basert på Trippel-Trumf-valget) -- symmetrisk med
  KORT-radens `satsId` som peker på satsen for valgt kort. Omregningssatsen er en fast
  konstant, ikke noe som "velges" per kjøp.
- **"Aktiv" sats:** `hentAktivSats()` slår opp på `(kilde, poengtype)` (samme
  sammensatte nøkkel som `prisma/seed.ts` upserter på) og krever `gyldigTil === null`.
- **Server re-validerer Trippel-Trumf:** klientens avkrysning kombineres alltid med
  `erTorsdag(kjopsdato)` server-side (`trippelTrumfGyldig`) -- en forfalsket `true` fra en
  ikke-torsdag blir stille korrigert til vanlig Trumf-bonus, ikke avvist som feil (samme
  "server re-sjekker alltid"-filosofi som Companion Ticket/Fly Premium).
- **"ca." bare på Trumf-raden, ikke på summen:** spec-2-4s I/O-matrise viser "sum 150"
  (uten "ca."), i motsetning til EXPERIENCE.mds frittstående "sum ca. 249"-tekst i
  fortellingen. Fulgte den frosne I/O-matrisen (sole source of truth) -- `Poengfordeling`
  setter "ca." bare på Trumf-tallet.
- **Ny CSS:** `.knapp-sekundaer` (DESIGN.mds "button-secondary") for "Registrer
  kjøp"-lenkene på Hjem/Kjøp, og `.poengfordeling*` (DESIGN.mds "Stablingsrad") i
  `tema.css`. Ingen nye UI-primitiver utover dette (Boundaries).
- **Refaktorering av `(app)/layout.tsx`:** flyttet BrukerProfil/poengmal-sjekken til
  `krevFullfortOppsett()`. `tests/app-layout.test.ts` forenklet til å bare dekke at
  `AppLayout` delegerer til (og propagerer redirect-feil fra) den delte hjelperen; selve
  sjekkens grener (ingen rad, `poengmal: null`, DB-feil) dekkes nå i
  `tests/krev-sesjon.test.ts`.

## Spec Change Log

## Review Triage Log

## Verification

**Commands:**
- `npm run lint` -- 0 feil, 0 advarsler.
- `npx tsc --noEmit` -- 0 feil.
- `npm test` -- opprinnelig 124/124 grønt (14 testfiler), også uten
  `DATABASE_URL`/`BETTER_AUTH_SECRET` satt (AD-11). Ny `tests/registrer-kjop-
  handlinger.test.ts` (12 tester etter review-rundens komma-desimal-tillegg, se Review
  Triage Log) dekker gyldig kjøp (vedlegg rad 1 og 3), butikk utenfor de ni, servers
  Trippel-Trumf-resjekk, 0 kr (grensetilfelle), komma-desimal beløp, ugyldig
  beløp/kort/dato/butikk, og uventet databasefeil.
- `docker compose up --build` (reell Postgres, ekte migrering+seed): kjørt. Logget inn som
  en fersk testbruker, fullført oppsett direkte i databasen, og kalte den faktiske
  `lagreKjop`-serverhandlingen over HTTP (Next.js' server-action-protokoll, `Next-Action`-
  header) for tre av testtabell-radene i `docs/vedlegg-satser.md`:
  - Rad 1 (450 kr, KIWI, Amex Elite, onsdag): `{kortpoeng:90, trumfPoeng:60,
    trumfStottet:true}` -- bekreftet i databasen (`Kjop` + 2 `Poengtransaksjon`-rader,
    riktig `satsId`/`trumfKronerOre`), og Hjem viste `1 090` (startverdi 1000 + 90) etter.
  - Rad 3 (450 kr, KIWI, Mastercard Premium, Trippel-Trumf-torsdag):
    `{kortpoeng:67, trumfPoeng:182, trumfStottet:true}`.
  - Rad 6-type (99 kr, "Rema 1000", ikke en av de ni): `{kortpoeng:19, trumfPoeng:0,
    trumfStottet:false}`, `satsId`/`trumfKronerOre` null på TRUMF-raden.
  - Ugyldig beløp ("abc"): `{ok:false, feil:{belop:"Oppgi et gyldig beløp (0 eller
    mer)."}}`, bekreftet at `kjop`-/`poengtransaksjon`-tabellene ikke fikk nye rader.
  - `/kjop` viser "Registrer kjøp"-lenken til `/registrer-kjop`.
  Testdataene (testbruker, `Kjop`/`Poengtransaksjon`-rader) ble ryddet opp igjen etter
  verifiseringen; `docker compose down` kjørt til slutt (uten `-v`, eksisterende
  `db-data`-volum fra tidligere historier er urørt).

**Åpne punkter / risiko:**
- `registrer-kjop-form.tsx` selv (feltfeil-visning, dato-/avkrysnings-interaktivitet) har
  fortsatt ingen komponenttest -- se "Akseptert testdekningshull" under.
  `poengfordeling.tsx` fikk derimot en egen test i review-runden (`tests/
  poengfordeling.test.ts`).

**Etter review-runden (se Review Triage Log):** 18 funn triagert -- 11 rettet (database-
indekser + regenerert migrering, case-insensitiv butikk-matching, lengdegrense,
fremtidsdato-sperre, komma-desimal-test, en kommentar, et feltnavn, en delt
dato-regex-fil, 2 nye testfiler for Hjem/Poengfordeling, "ca. 0 poeng"-fiksen), 4 utsatt
til `deferred-work.md` (pre-eksisterende mønstre), 3 avvist. `npm run lint`/`tsc --noEmit`
0 feil, `npm test` 131/131 grønt (opp fra 124). Orkestrator bekreftet selv uavhengig i en
fersk Docker-runde: rad 9/12/15 fra testtabellen, et ugyldig beløp, en helt fri "Annen
butikk"-tekst, en fremtidsdatert handel (korrekt avvist), en liten-bokstav "kiwi"-match
(korrekt godkjent som Trumf-butikk), og en 1-krone-handel som eksakt rammer
`trumfStottet:true`+`trumfPoeng:0`-grensetilfellet "ca. 0 poeng"-fiksen retter.

**Akseptert testdekningshull (bekreftet av orkestrator):** matrisens to rent klientside-
UI-rader ("Trippel-Trumf-avkrysningen er deaktivert på ikke-torsdag", "bare ett kort
vises når bruker har ett kort") har ingen automatisert test — samme allerede aksepterte
`@testing-library`-grense som alle tidligere UI-historier (1.5–1.8) traff. Begge er
enkle, lesbare betingede render-grener bekreftet ved kodelesing; den SERVER-side
re-valideringen av Trippel-Trumf-regelen (den delen som faktisk beskytter mot forfalskede
data) ER testet. Orkestrator kjørte selv en fersk, uavhengig Docker-runde: rad 9, 12, 15
fra testtabellen (ikke rørt av implementerens egen manuelle sjekk, som bare dekket rad
1/3/butikk-utenfor-de-ni), ugyldig beløp, og en helt fri "Annen butikk"-tekst ("Min lokale
kolonial") — alle stemte eksakt, inkludert `satsId`/`trumfKronerOre` null-mønsteret i
databasen og Hjems nye "4 001" (1000 startverdi + 150 + 1851 + 1000 kortpoeng).
