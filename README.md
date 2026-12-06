# G119 — Anneli

Gruppeprosjekt i **IBE160 Programmering med KI** ved Høgskolen i Molde, høsten 2026 (15 studiepoeng).

Repoet inneholder gruppens applikasjon og dokumentasjon av utvikling, testing og kvalitetssikring med KI.

## Medlemmer

- Anneli Gausdal

## Om appen

En app for SAS EuroBonus-medlemmer som bruker Trumf og SAS-tilknyttede betalingskort
(Amex Elite, Mastercard Premium). Appen regner ut hvor mange poeng et kjøp gir — fordelt
på kort og Trumf — slik at brukeren ikke må huske satser eller regne selv:

- **Registrer kjøp** og se poengfordelingen (kort + Trumf) med en gang.
- **Hjem** viser fremgang mot et poengmål, med overførte og ventende Trumf-poeng vist
  separat (poeng regnes ikke med før Trumf-kronene faktisk er overført til EuroBonus).
- **Før kjøp** anbefaler hvilket kort som gir flest poeng i en butikk, oppdatert mens du
  skriver — ingen «Beregn»-knapp.
- Alle beregninger gjøres av en egen regelmotor (`src/domain/`), ikke av en KI.

v1 dekker Trumf og de to SAS-korttypene over — ikke andre poengkilder, og ikke
fritekstregistrering med KI (planlagt i en senere epic).

## Forutsetninger

- [Docker](https://www.docker.com/) med Docker Compose (for å kjøre appen)
- [Node.js](https://nodejs.org/) 22 LTS og npm (for å kjøre tester lokalt uten Docker)

### API-nøkler

**Ingen API-nøkler er nødvendige for å kjøre appen.** Alt i v1 — innlogging,
registrering av kjøp, regelmotoren, Hjem og Før kjøp — fungerer uten nettverkstilgang
og uten noen `.env`-verdier satt (standardverdier for lokal utvikling brukes
automatisk, se under). Fritekstregistrering med KI (som ville brukt en OpenRouter-
nøkkel, NFR-2) er ikke bygget i v1 og er derfor ikke et krav for å kjøre appen i det
hele tatt.

## Kjøre appen

```sh
docker compose up
```

Dette starter PostgreSQL og appen, kjører databasemigreringer og seed
automatisk, og innlogging er tilgjengelig på <http://localhost:3000>
(uinnlogget sendes du til `/logg-inn`). Mangler `.env`, brukes
standardverdier for lokal utvikling (satt i `docker-compose.yml`) — appen
krasjer ikke.

Skal du sette egne verdier, kopier `.env.example` til `.env` og fyll inn.

### Testbruker (NFR-6)

Seed-skriptet (`prisma/seed.ts`) oppretter denne oppdiktede testbrukeren
automatisk hver gang `docker compose up` kjører (idempotent — oppretter den
ikke på nytt hvis den finnes):

- E-post: `petter@eksempel.test`
- Passord: `kiwi-trumf-1808`

Logg inn med disse opplysningene på <http://localhost:3000/logg-inn>, eller
opprett en ny konto på `/opprett-konto`.

Testbrukeren har allerede begge kort, et poengmål og startverdier satt opp, pluss 13
oppdiktede kjøp spredt over flere butikker og datoer — Hjem, Kjøp og Før kjøp viser
meningsfulle tall med én gang, uten at du må registrere noe selv først. Kjøpene
seedes bare én gang per database (ikke på nytt ved hver `docker compose up`), slik at
egne, ekte kjøp du registrerer senere ikke overskrives.

## Kjøre tester

```sh
npm install
npm test
```

Testene kjører med Vitest, uten nettverk og uten nøkler.

## Lint

```sh
npm run lint
```

`src/domain/` er en ren kjerne (AD-2): den kan ikke importere fra `src/app/`
eller Prisma, og kan ikke bruke `fetch` eller klokken (`Date.now()`/`new Date()`)
direkte. Lint-regelen håndhever dette og feiler med en melding som peker til AD-2.

## Mappestruktur

```text
src/
  domain/   # ren regelmotor (AD-2) — ingen database, nettverk eller klokke
  app/      # sider, serverfunksjoner, config, fillagring
prisma/     # datamodell og migreringer (AD-3)
tests/      # Vitest mot domain/
docs/       # PRD, vedlegg, prosessdokumentasjon
```

## Dokumentasjon

- [`docs/product-brief.md`](docs/product-brief.md) — opprinnelig idé og problem.
- [`docs/prd.md`](docs/prd.md) — produktkrav (FR-/NFR-/AR-IDer brukt i koden og commit-meldingene).
- [`_bmad-output/planning-artifacts/epics.md`](_bmad-output/planning-artifacts/epics.md) — historiene (epics/stories) appen er bygget fra, med akseptansekriterier.
- [`docs/vedlegg-satser.md`](docs/vedlegg-satser.md) / [`docs/verifiseringsliste.md`](docs/verifiseringsliste.md) — satsene appen bruker, og hvor sikre de er.
- [`.logs/`](.logs/) — sesjonslogger: oppgave, plan og resultat for hver utviklingsøkt, per bruker.
- [`docs/prosess/README.md`](docs/prosess/README.md) — oversikt over hele prosessen fra idé til kode, inkl. en FR-til-historie-til-commit-tabell og arkitekturvalgene med begrunnelse.
- [`docs/testplan.md`](docs/testplan.md) — hva som er testet, hvordan, og resultatet.
