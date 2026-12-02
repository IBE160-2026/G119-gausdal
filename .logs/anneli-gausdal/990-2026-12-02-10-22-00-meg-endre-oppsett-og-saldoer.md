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
