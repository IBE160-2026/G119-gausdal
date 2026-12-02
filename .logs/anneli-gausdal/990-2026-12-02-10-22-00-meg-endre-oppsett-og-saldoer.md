# Meg: endre oppsett og saldoer

## 2026-12-02 kl. 10:22 — Anneli Gausdal

### Oppgave
Implementere `spec-1-7-meg-endre-oppsett-og-saldoer.md` (Story 1.7, del A): gjøre
Meg-fanen (`src/app/(app)/meg/page.tsx`, i dag Story 1.3s plassholder) til en ekte Server
Component med en lesbar oppsummering av kort/Trumf/SkyTeam/mål, en "Endre
oppsett"-lenke til de eksisterende `/oppsett`-/`/oppsett/mal`-skjemaene (uendret), og en
ny, lettere "Oppdater saldoer"-widget for de fire startverdiene (poeng i dag, siste 12
mnd, Amex-forbruk, Trumf-kroner) som gjenbruker den eksisterende `lagreMal()`-handlingen.
"Slett konto" er bevisst utelatt (egen historie, se `deferred-work.md` — delingen var
allerede gjort før denne sesjonen startet).

### Plan
- Leste hele spec-filen (`context: []` i frontmatter, ingen ekstra kontekstfiler) og alle
  Code Map-filene: `(app)/meg/page.tsx` (gammel plassholder), `(app)/page.tsx` (Hjem,
  samme datahentingsmønster), `oppsett/mal/{page,handlinger,mal-form}.tsx`,
  `oppsett/{page,oppsett-form}.tsx`, `oppsett/tall.ts`, `norsk-format.ts`,
  `krev-sesjon.ts`, `(app)/layout.tsx`, `prisma/schema.prisma` (bekreftet
  `BrukerProfil.updatedAt` finnes allerede), `components/{malkort,hovedtallkort}.tsx`,
  `tema.css`, EXPERIENCE.mds komponenttabell (linje 36, Meg-fanen).
- Implementerte i rekkefølge: `src/app/norsk-format.ts` (`formaterDato`) + 2 nye tester i
  `tests/norsk-format.test.ts`, `src/app/(app)/meg/logg-ut-knapp.tsx` (ny — flyttet
  uendret utloggingslogikk ut av `page.tsx`), `src/app/(app)/meg/saldo-form.tsx` (ny,
  client — fire felt, kaller `lagreMal()` fra `../../oppsett/mal/handlinger` uendret),
  `src/app/(app)/meg/page.tsx` (omskrevet til Server Component).
- Verifiserte med `npm run lint`, `npx tsc --noEmit`, `npm test`, så en full
  `docker compose up --build` mot ekte Postgres med ekte HTTP-kall (se Resultat).

### Resultat
**Nye filer:** `src/app/(app)/meg/logg-ut-knapp.tsx`, `src/app/(app)/meg/saldo-form.tsx`.
**Endret:** `src/app/(app)/meg/page.tsx` (plassholder → Server Component),
`src/app/norsk-format.ts` (+`formaterDato`), `tests/norsk-format.test.ts` (+2 tester),
`_bmad-output/implementation-artifacts/spec-1-7-meg-endre-oppsett-og-saldoer.md` (Tasks
til `[x]`, Implementation Notes fylt ut), `_bmad-output/implementation-artifacts/
sprint-status.yaml` (`1-7-…`: `in-progress` → `review`).

`npm run lint` 0 feil, `npx tsc --noEmit` 0 feil, `npm test` 46/46 grønt (44 eksisterende +
2 nye).

**Full `docker compose up --build` mot ekte Postgres** (gjenbrukte eksisterende
testbruker `petter@eksempel.test` fra et tidligere sesjonsvolum). Logget inn via
`POST /api/auth/sign-in/email`, satte `BrukerKort`/`BrukerProfil` direkte i databasen
(slettet igjen etter sjekken), og bekreftet HELE spec-ens I/O-matrise mot ekte HTTP-kall:
1. **Fullført oppsett** (`curl GET /meg`): oppsummeringen viser kort, Trumf-status,
   SkyTeam-valg, poengmål, Companion Ticket/Fly Premium, "sist oppdatert [dato]", og
   `SaldoForm` forhåndsutfylt med de fire startverdiene — nøyaktig som satt i databasen.
2. **Oppdaterer saldo-verdier**: fant `lagreMal`s server-action-ID i
   `.next/server/server-reference-manifest.json` (bekreftet registrert under BÅDE
   `app/(app)/meg/page` og `app/oppsett/mal/page` — samme handling, ikke en parallell
   valideringssti), kalte den direkte med `curl -H "Next-Action: <id>"`. Gyldig lagring
   ga `{"ok":true}`, databasen fikk nye verdier OG `updatedAt` hoppet til
   innsendingstidspunktet; en etterfølgende `curl GET /meg` viste riktig ny "sist
   oppdatert [dato]"-tekst og skjemaet forhåndsutfylt med de nye verdiene.
3. **Ugyldig verdi** (`bonuspoengIDag: "-5"`): fikk feltfeil tilbake
   (`"Oppgi et gyldig antall poeng (0 eller mer)."`), og bekreftet i databasen at
   ingenting ble lagret.
4. **Fly Premium ikke valgt**: satte `harFlyPremium: false` i databasen — "Poeng
   opptjent siste 12 måneder"-feltet og Fly Premium-oppsummeringslinjen var begge borte
   fra rendret HTML.
5. Bekreftet at "Endre oppsett" peker til `href="/oppsett"` (ikke navigert dit faktisk —
   `/oppsett`/`/oppsett/mal` er uendret og allerede verifisert i Story 1.4/1.5).

Testdata slettet igjen, `docker compose down` kjørt. Full detaljert verifiseringslogg
ligger i spec-filens Implementation Notes-seksjon.

### Åpne punkter
- Ingen flerreviewer-kodegjennomgang (`bmad-code-review` el.) kjørt denne sesjonen — bør
  kjøres mot diffen før `1-7-meg-endre-oppsett-oppdatere-saldoer-og-slette-konto` settes
  til `done` i `sprint-status.yaml`.
- Anneli bør selv bekrefte Meg visuelt i en ekte nettleser (oppsummeringslayout,
  saldo-widget, feltfeil, "Endre oppsett"-klikk, "Logg ut", mørk modus, skjermleser) —
  ikke gjort her (bare `curl`/rendret HTML og ett direkte server-action-kall).
- Ikke pushet til GitHub ennå (venter på eksplisitt forespørsel, som alltid).

Speiles i `issues.md`.

## 2026-12-02 kl. 10:44 — Anneli Gausdal

### Oppgave
Fortsette bmad-build-sekvensen videre etter Story 1.6 (brukerens "bare fortsett"):
Story 1.7s redigeringsdel ble delt i to (brukervalg via AskUserQuestion — "Slett konto"
utsatt til egen historie, se `deferred-work.md`), spec-en for del A skrevet og godkjent,
implementert av egen agent, og i denne økten: egen uavhengig verifisering, full
step-04-review (3 parallelle gjennomganger), triage og landing.

### Plan
- Kjørte `npm run lint`/`tsc`/`test` selv, så en fersk `docker compose up --build` med
  egen testbruker for å gjenskape I/O-matrisens fem rader selv (ikke bare lese
  implementererens rapport) — inkludert å finne `lagreMal`s server-action-ID i
  manifestet og kalle den direkte.
- Kjørte 3 parallelle gjennomganger (blind-hunter: 10 funn, edge-case-hunter: 3 funn,
  verification-gap: 2 funn + 1 notat) mot diffen, ventet til alle tre var inne, triagerte
  hvert funn selv med egen verifisering (aldri tatt reviewer-påstander for god fisk).

### Resultat
**Triage (13 unike funn etter sammenslåing av 2 rotårsak-par):** 4 rettet i kode
(`patch`), 6 utsatt til `deferred-work.md` (`defer`, pre-eksisterende mønstre eller
testinfrastruktur-grenser), 3 avvist (2 `false` — påstått feil inntreffer ikke, verifisert
mot kode; 1 avvist fordi fiksen bare var å redigere spec-teksten).

**Rettet (sendt til implementeringsagenten, bekreftet av meg etterpå):**
- `formaterDato` manglet `timeZone: 'Europe/Oslo'` — brukte servertidssonen (bekreftet
  UTC i containeren via `node -e "Intl.DateTimeFormat().resolvedOptions().timeZone"`), så
  "sist oppdatert" viste gårsdagens dato et par timer rundt Oslo-midnatt, hver dag. Egen
  Docker-test med `updatedAt` satt til `2026-12-02 23:30 UTC` (= `2026-12-03 00:30`
  Oslo-tid) bekreftet fiksen: viser nå korrekt "3. desember", ikke "2. desember".
- `SaldoForm` ga ingen skjermleser-tilgjengelig bekreftelse etter lagring — lagt til
  `role="status"`-melding ("Lagret.").
- Megs Companion Ticket/Fly Premium-re-sjekk mot ekte `BrukerKort` var helt utestet — ny
  `tests/meg-page.test.ts` (samme mock-mønster som `tests/app-layout.test.ts`, pluss
  `renderToStaticMarkup` for å lese tekstinnhold).
- `brukerKort.findMany` i Meg manglet `orderBy` — kortnavn-rekkefølgen i oppsummeringen var
  ikke garantert stabil. Lagt til `orderBy: { kort: { navn: 'asc' } }`. Egen Docker-test
  med kortene satt inn i omvendt rekkefølge bekreftet: viser nå alltid "Amex Elite,
  Mastercard Premium" uavhengig av innsettingsrekkefølge.

`npm run lint` 0 feil, `npx tsc --noEmit` 0 feil, `npm test` 48/48 grønt (opp fra 46).

**Utsatt til `deferred-work.md` (6 funn):** `page.tsx`s blanke-side-fallback og
ubeskyttede `Promise.all` (pre-eksisterende fra Story 1.6s Hjem-mønster, ikke innført her),
samtidig-redigering-i-to-faner-risiko (samme lav-sannsynlighet-vurdering som et identisk,
allerede utsatt funn fra Story 1.4), `SaldoForm`s egen klient-logikk fortsatt utestet
(samme `@testing-library`-grense som Story 1.2s deferred-work.md-oppføring),
`SaldoForm`s faste Companion Ticket/Fly Premium-videresending utestet (krever enten DOM-
testing eller en `lagreMal`-enhetstest utenfor denne diffen), og
`AMEX_ELITE_KODE`/`MASTERCARD_PREMIUM_KODE` nå dupliserte i fire filer (pre-eksisterende
mønster fra Story 1.5/1.6).

**Landet i 3 commits** på `claude/eager-carson-eldvjj`: 923a603 (`formaterDato`),
c6f10ba (Meg-siden, SaldoForm, LoggUtKnapp, ny test), 35766d8 (spec til `done`,
triage-logg, deferred-work, sprint-status).

Spec-filens `status: 'done'`. `sprint-status.yaml` har
`1-7-meg-endre-oppsett-oppdatere-saldoer-og-slette-konto` fortsatt på `review` — venter på
Annelis egen nettleser-bekreftelse, samme mønster som alle tidligere historier.

### Åpne punkter
- Anneli bør selv bekrefte Meg visuelt i en ekte nettleser (oppsummeringslayout,
  saldo-widget inkl. "Lagret."-meldingen, feltfeil, "Endre oppsett"-klikk, "Logg ut",
  mørk modus, skjermleser) før `1-7-…` settes til `done` i `sprint-status.yaml`.
- "Slett konto"-delen av Story 1.7 er en egen, ikke påbegynt historie (se
  `deferred-work.md`).
- Ikke pushet til GitHub ennå (venter på eksplisitt forespørsel, som alltid).

Speiles i `issues.md`.
