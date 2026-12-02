# Satser og butikker som data

## 2026-12-02 kl. 15:04 — Anneli Gausdal

### Oppgave
Implementer `_bmad-output/implementation-artifacts/spec-2-1-satser-og-butikker-som-data.md`
(Story 2.1): legg satser (Amex Elite, Mastercard Premium, Trumf-bonus, Trippel-Trumf,
Trumf-til-EuroBonus) og de ni Trumf-butikkene i databasen som data, ikke hardkodet i
`src/domain/`, slik at en satsendring (SK-5) ikke krever kodeendring før regelmotoren
(Story 2.2/2.3) bygges.

### Plan
- Les spec + `docs/vedlegg-satser.md` + `docs/verifiseringsliste.md` +
  `prisma/schema.prisma` + `prisma/seed.ts` (Code Map-filene).
- Legg til `Sats`/`Butikk`-modeller i `prisma/schema.prisma`.
- Kjør Prisma-migrering mot kjørende lokal Postgres (docker compose).
- Legg til `SATS_SEED`/`BUTIKK_SEED` + `seedSatser()`/`seedButikker()` i `prisma/seed.ts`,
  kjedet inn i `main().then(...)`-mønsteret.
- Skriv `tests/prisma-seed-data.test.ts`.
- Verifiser: `npm run lint`, `npx tsc --noEmit`, `npm test`, `docker compose up --build` +
  `psql`-spørringer, idempotens, SK-5-scenarioet.

### Resultat
- `prisma/schema.prisma`: ny `Sats`-modell (`id`, `kilde`, `poengtype`-diskriminator,
  `verdi: Decimal`, `gyldigFra`, `gyldigTil?`, `kildeUrl?`, `verifisertDato?`) med
  `@@unique([kilde, poengtype])` (nødvendig for idempotent `upsert` — ingen enkelt felt er
  unikt siden to kort begge kan ha `poengtype: "KORTPOENG"`). Ny `Butikk`-modell (`id`,
  `navn @unique`, `amexGodtas`).
- Migrering `prisma/migrations/20261202135653_legg_til_sats_og_butikk/` opprettet og kjørt
  mot lokal Postgres (docker, `g119-gausdal-db-1`).
- `prisma/seed.ts`: `SATS_SEED` (5 rader) og `BUTIKK_SEED` (9 rader), begge eksportert for
  test uten database. `seedSatser()`/`seedButikker()` kjedet inn:
  `main().then(seedKort).then(seedSatser).then(seedButikker)`.
  - Satser: Amex Elite 20/100kr, Mastercard Premium 15/100kr (NOK), Trumf-bonus 1 %,
    Trippel-Trumf 3 %, Trumf→EuroBonus 13,5 poeng/krone — alle med `verifisertDato: null`
    (ingen er "bekreftet" i `docs/verifiseringsliste.md`). `gyldigFra` satt til
    2026-11-17 (datoen skjermbildene i vedlegget er fra). `kildeUrl` satt til
    saseurobonusmastercard.no/trumf.no der vedlegget navngir domenet, `null` for Amex
    Elite (intet domene oppgitt der).
  - Butikker: MENY, KIWI, SPAR, Joker, CC Mat, Jacob's, Lerøy Mat, Nærbutikken, Gigaboks —
    alle `amexGodtas: true` (tolkning av vedleggets generelle regel, se Åpne punkter).
- **Teknisk fiks utover spec sin Code Map:** et statisk `import { db } from
  '../src/app/db'` i toppen av `prisma/seed.ts` ville kjørt `src/app/config.ts`s
  miljøvariabel-validering (kaster uten `DATABASE_URL`/`BETTER_AUTH_SECRET`) bare av å
  importere `SATS_SEED`/`BUTIKK_SEED` i testen — i strid med AD-11 ("npm test skal kjøre
  uten nøkler og uten nettverk"). Fikset med en lazy `hentDb()`-helper (dynamisk
  `import('../src/app/db')` i hver seed-funksjon) og en `erHovedmodul`-vakt
  (`path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)`) rundt
  kjøre-kjeden i bunnen, slik at selve seedingen bare skjer når filen kjøres som skript.
- `tests/prisma-seed-data.test.ts` (ny, 9 tester): importerer `SATS_SEED`/`BUTIKK_SEED`
  direkte, sjekker alle 5 satsverdier (inkl. at `verifisertDato` er `null` på alle), alle
  9 butikknavn og `amexGodtas`.
- Verifisering (alt grønt):
  - `npm run lint` — 0 feil. `npx tsc --noEmit` — 0 feil.
  - `npm test` kjørt med `DATABASE_URL`/`BETTER_AUTH_SECRET` eksplisitt fjernet fra
    miljøet (bevis på "ingen database") — 58/58 grønt (49 eksisterende + 9 nye).
  - `docker compose up --build`: seed logget "satskatalogen ... er oppdatert" og
    "butikkatalogen ... er oppdatert"; `docker compose exec db psql -c "select * from
    sats"` / `"select * from butikk"` viste nøyaktig 5/9 rader med forventede verdier.
  - Idempotens: kjørte `tsx prisma/seed.ts` to ganger på rad — fortsatt 5/9 rader.
  - SK-5-scenarioet: endret Mastercard Premium-verdien i `SATS_SEED` fra 15 til 16
    midlertidig, kjørte seed på nytt — raden ble oppdatert til 16 uten ny rad, deretter
    tilbakestilt til 15 og re-seedet.
  - Bekreftet at ingen sats-/kort-tall finnes i `src/domain/` (grep mot `fly-premium.ts`
    og `hello.ts` — ingen treff).
- Oppdatert `_bmad-output/implementation-artifacts/spec-2-1-satser-og-butikker-som-data.md`:
  alle 4 execution-tasks `[x]`, Implementation Notes og Verification-seksjonene fylt ut.
- Ikke committet (ingen git-commit kjørt i denne økten utover denne loggen).

### Åpne punkter
- `Butikk.amexGodtas: true` på alle ni butikker er en tolkning av den generelle regelen i
  `docs/vedlegg-satser.md` ("American Express godtas i alle NorgesGruppen- og
  Coop-butikker"), men selve punktet (`docs/verifiseringsliste.md` punkt 6,
  "Amex-akseptanse i de ni butikkene") er fortsatt uverifisert — bør kontrolleres av
  Anneli før regelmotoren (2.2/2.3) viser dette til bruker.
- `kildeUrl` er `null` for Amex Elite-satsen (intet domenenavn oppgitt i vedlegget for den
  satsen) — ikke en feil, bare ufullstendig kildedata, samme status som
  `verifisertDato: null` for alle fem.
- Ingen egen flerreviewer-kodegjennomgang kjørt i denne økten (bare direkte
  implementering + egen verifisering av lint/tsc/test/Docker).

## 2026-12-02 kl. 21:27 — Anneli Gausdal

### Oppgave
Fortsette bmad-build-sekvensen inn i Epic 2 (brukerens "la slett konto vente, gå videre
til Epic 2"). Fullføre resten av prosessen for Story 2.1: egen uavhengig verifisering,
3-lags kodegjennomgang, triage, patching, landing.

### Plan
- Kompilerte `epic-2-context.md` (ny, via egen agent) siden ingen fantes for Epic 2.
- Skrev og godkjente spec-en for Story 2.1 selv (dispatch-rute, siden en databasemigrering
  regnes som irreversibel per bmad-build-reglene).
- Egen uavhengig verifisering (lint/tsc/test uten database/Docker) av implementeringen
  FØR review.
- Kjørte 3 parallelle gjennomganger mot diffen — 5 lanseringsforsøk feilet pga.
  infrastrukturfeil (agent-stalling), lykkes på 6. forsøk etter å ha spurt brukeren om å
  prøve igjen.
- Triagerte alle 11 unike funn selv, med egen verifisering av hver påstand.

### Resultat
**Triage (11 funn):** 6 rettet i kode (`patch`), 4 utsatt til `deferred-work.md`
(pre-eksisterende mønstre eller fremtidige designspørsmål for 2.2/2.3), 1 avvist (`false`
— eksplisitt, allerede godkjent omfangsavgrensning).

**Viktigst — fant jeg en reell feil i min EGEN spec-tekst**, ikke en kodefeil: AC-en sa
"ingen av de fem satsene er bekreftet", men `docs/verifiseringsliste.md`s Status-seksjon
merker nøyaktig én av dem (Trumf→EuroBonus, 13,5 poeng/krone, "Punkt 4") som ubetinget
"bekreftet" — ikke "delvis" som de fire andre. Rettet spec-ens AC-tekst selv (Spec Change
Log), og sendte den tilhørende kodefiksen (sette `verifisertDato` på nøyaktig denne ene
raden) som en liten, kontrollert patch i stedet for en full spec-re-derivering, siden
resten av koden allerede var riktig.

**Rettet (sendt til implementeringsagenten, bekreftet av meg etterpå):**
- Den nye "kjør bare som skript"-vakten (`erHovedmodul`) i `prisma/seed.ts` hadde INGEN
  test — verification-gap-reviewer beviste konkret at å bryte den gir stille svikt (seed
  kjører aldri, `npx prisma db seed` exit 0 uten feil, 58/58 tester fortsatt grønt). Lagt
  til en ny subprocess-basert regresjonstest (`tests/prisma-seed-main.test.ts`, spawner
  `tsx prisma/seed.ts` med ugyldig `DATABASE_URL`, bekrefter at prosessen faktisk prøver
  en databasetilkobling) + en `console.warn` i en ny `else`-grein for synlighet.
- `.finally()` kalte `hentDb()` på nytt uavhengig av `main()`s eget kall — risiko for en
  ufanget "unhandled rejection" hvis det første kallet feilet. Rettet til å hente `db` én
  gang og gjenbruke referansen.
- Trumf-til-EuroBonus-raden fikk `verifisertDato` satt (se over).
- Testene manglet assertions for `kildeUrl`/`gyldigFra` på alle rader — lagt til.
- Amex Elite fikk en reell `kildeUrl` (`docs/verifiseringsliste.md` punkt 2 navngir en).
- `Sats.verdi` fikk eksplisitt `@db.Decimal(10, 4)` (var Prisma-standard `(65,30)`) —
  migreringen (ikke committet ennå) ble regenerert rent i stedet for en ny migrering.

**Verifisert av meg etter patching:** `npm run lint`/`tsc --noEmit` 0 feil, `npm test`
(uten database/nøkler) 59/59 grønt (opp fra 58). Fersk `docker compose up --build`:
`\d sats` viser `numeric(10,4)`, nøyaktig én rad har `verifisertDato` satt, Amex Elite har
`kildeUrl`.

**Utsatt til `deferred-work.md` (4 funn):** satsendringer overskriver i stedet for å
versjoneres (spenning mot `gyldigFra`/`gyldigTil` — et spørsmål for 2.2/2.3, ikke denne
historien), `Butikk` har ingen verifiseringsfelt (matcher AR-4s eksplisitte
Sats-only-avgrensning), `poengtype` har ingen database-enum/CHECK (ingen kode leser det
ennå), ingen `$transaction` rundt seed-upsertene (identisk, pre-eksisterende mønster fra
`seedKort`).

**Landet i 2 commits** på `claude/eager-carson-eldvjj`: 4935aed (skjema, migrering, seed,
tester), ddf3196 (spec til `done`, triage-logg, epic-2-kontekst, deferred-work,
sprint-status).

Spec-filens `status: 'done'`. `sprint-status.yaml` har `2-1-satser-og-butikker-som-data`
satt rett til `done` (ikke `review`) — historien har ingen brukervendt side å bekrefte i
nettleser, bare databaselag som 2.2/2.3 bygger videre på.

### Åpne punkter
- `Butikk.amexGodtas: true` på alle ni butikker er fortsatt uverifisert
  (`docs/verifiseringsliste.md` punkt 6) — bør kontrolleres av Anneli før regelmotoren
  (2.2/2.3) viser dette til bruker. (Uendret fra forrige seksjon.)
- Ikke pushet til GitHub ennå (venter på eksplisitt forespørsel, som alltid).

Speiles i `issues.md`.
