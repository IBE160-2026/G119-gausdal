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
