---
title: 'Meg: se e-post og bytte passord'
type: 'feature'
created: '2026-12-02'
status: 'done'
route: 'oneshot'
review_loop_iteration: 0
context: []
---

<frozen-after-approval reason="human-owned intent — do not modify unless human renegotiates">

## Intent

**Problem:** Meg-fanen (`src/app/(app)/meg/page.tsx`, Story 1.7) viser kort/mål/saldo-
oppsummering, men ingenting om kontoen selv — brukeren kan ikke se hvilken e-post hen er
logget inn med, og kan ikke bytte passord uten å kontakte utvikler.

**Approach:** Legg til en kontodel på Meg: (1) vis `sesjon.user.email` (allerede
tilgjengelig fra `krevSesjon()`, ingen ny database-spørring), og (2) en ny
"Bytt passord"-widget (klientkomponent) som kaller Better Auths innebygde
`authClient.changePassword({ currentPassword, newPassword, revokeOtherSessions: false })`
direkte (samme mønster som `authClient.signUp.email()` i `opprett-konto/page.tsx` — ingen
egen Server Action/`handlinger.ts` nødvendig, siden Better Auth selv eier dette
endepunktet). Feilkoder (`INVALID_PASSWORD`, `PASSWORD_TOO_SHORT`, `PASSWORD_TOO_LONG`)
mappes til norske feltfeil, samme mønster som `tolkFeil()` i `opprett-konto/page.tsx`.
Nytt passord bekreftes med et andre felt i klienten (Better Auth tar bare ett
`newPassword`-felt — "er de like"-sjekken skjer i komponenten selv før kallet). Ved
suksess: tøm feltene, vis en kort bekreftelse ("Passord byttet.", `role="status"`, samme
mønster som `SaldoForm`s "Lagret."). `revokeOtherSessions: false` slik at brukeren selv
forblir innlogget (AC: "jeg forblir innlogget").

Ingen ny migrering — Better Auth eier `user`/`account`-tabellene og `changePassword`-
endepunktet allerede (bekreftet: `node_modules/better-auth/dist/api/routes/
update-user.mjs`, innebygd i `emailAndPassword`, ingen plugin trengs).

</frozen-after-approval>

## Review Triage Log

Kjørt: 1 blind-hunter-gjennomgang (oneshot-ruten bruker bare dette laget) mot de endrede
filene, pluss egen uavhengig verifisering (lint/tsc/test/Docker) før og etter patching.

1. Konto-seksjonens nye innhold (e-post-linje) hadde ingen regresjonstest —
   `krevSesjonMock` manglet `email`, og ingen test sjekket "E-post: ..."-teksten.
   **Verdikt: medium** (reell dekningsgap på helt nytt, brukervendt innhold, triviell
   fiks). **Rute: patch** — lagt til `email` i mocken og en ny test i
   `tests/meg-page.test.ts`.
2. `revokeOtherSessions: false` betyr at andre innloggede enheter forblir innlogget
   på ubestemt tid etter et passordbytte — vanlig sikkerhetspraksis er å logge ut andre
   enheter ved bytte. **Verifisert selv:** lest Better Auths `update-user.mjs` —
   `revokeOtherSessions: true` sletter ALLE sesjoner (inkludert den nåværende) og
   oppretter umiddelbart en ny sesjon + cookie i samme svar, så brukeren selv forblir
   innlogget uansett (AC-en holder). **Verdikt: medium** (reell sikkerhetsforbedring,
   triviell fiks — ett boolsk flagg). **Rute: patch.** Bekreftet i Docker med to separate
   sesjoner ("enhet 1"/"enhet 2"): etter bytte på enhet 2 ble enhet 1s sesjon `null`
   (utlogget), mens enhet 2 (med ny cookie fra svaret) forble innlogget.
3. Test-filens `describe('MegSide (spec-1-7)')`-navn var ikke oppdatert etter at filen
   også ble endret for spec-1-8. **Verdikt: low** (kosmetisk, triviell fiks). **Rute:
   patch** — endret til `(spec-1-7/1-8)`.
4. "Konto"-seksjonen blander en statisk e-post-linje med `ByttPassordForm` under samme
   `<h2>`, uten en under-overskrift/`<legend>` som skiller dem for skjermleser-brukere.
   **Verifisert selv:** identisk, allerede eksisterende mønster i "Oppdater
   saldoer"-seksjonen fra Story 1.7 (statisk "sist oppdatert"-tekst + `SaldoForm` under
   samme `<h2>`, uten egen under-overskrift). **Verdikt: low, matcher etablert mønster
   andre steder på samme side.** **Rute: defer.**
5. Ingen passordkrav (min/maks lengde) vises på forhånd — brukeren lærer grensene først
   etter en feilet innsending. **Verifisert selv:** identisk mangel i
   `opprett-konto/page.tsx` (samme passordfelt-mønster, ingen hjelpetekst om krav der
   heller). **Verdikt: low, matcher eksisterende konvensjon i appens andre
   auth-skjemaer.** **Rute: defer.**
6. `tolkFeil()`s standardgrein sluker `CREDENTIAL_ACCOUNT_NOT_FOUND` inn i en generisk
   "prøv igjen"-melding, selv om denne feilen betyr brukeren aldri kan lykkes.
   **Verifisert selv:** denne feilen krever en brukerkonto UTEN passord-credential — denne
   appen har bare e-post+passord (`auth.ts`, ingen sosiale leverandører), så enhver bruker
   opprettet via `opprett-konto` har alltid en passord-credential. **Verdikt: false** —
   tilstanden er ikke oppnåelig for noen bruker av denne appen.
7. "Passord byttet."-meldingen fjernes bare ved neste innsending, ikke når brukeren
   redigerer et felt uten å sende på nytt. **Verdikt: low, akseptert** — identisk,
   allerede akseptert avveining som `SaldoForm`s "Lagret."-melding fra Story 1.7 (samme
   mønster, ikke flagget som et problem der heller). **Avvist** (triviell nytte, fiksen
   krever mer enn en direkte retting — `onChange` på tre felt).
8. Ved `INVALID_PASSWORD` forblir "nytt"/"bekreft"-feltene fylt ut mens bare
   "nåværende"-feltets feil vises — kalt "inkonsekvent" feltfjerning. **Verdikt: false** —
   dette er tilsiktet, rimelig oppførsel (brukeren skal ikke måtte skrive de nye
   passordene på nytt bare fordi det GAMLE passordet var feil); ingen reell skade
   identifisert utover en smakssak.

## Implementation Notes

Implementert direkte (liten endring, ingen dispatch til egen agent). Nye filer:
`src/app/(app)/meg/bytt-passord-form.tsx`. Endret: `src/app/(app)/meg/page.tsx` (ny
"Konto"-seksjon med e-post + `ByttPassordForm`, over "Oppsett"-seksjonen fra Story 1.7),
`tests/meg-page.test.ts` (ny `vi.mock` for `bytt-passord-form` — samme
`@/*`-alias-begrunnelse som den eksisterende `logg-ut-knapp`-mocken).

**Overraskelse:** `npm test` feilet først med "Cannot find package '@/app/auth-client'"
fra `tests/meg-page.test.ts`, siden den nye `ByttPassordForm` (som `page.tsx` nå
importerer) bruker samme `@/*`-alias som `LoggUtKnapp` allerede hadde — testen mocket bare
`logg-ut-knapp`, ikke den nye filen. Rettet med samme mock-mønster.

**Verifisering utført av meg:** `npm run lint`/`tsc --noEmit`/`npm test` grønt (48/48,
ingen nye tester lagt til utover mock-fiksen — selve `ByttPassordForm` er utestet av samme
grunn som `SaldoForm` i Story 1.7, se `deferred-work.md`). Full `docker compose up
--build` mot ekte Postgres, egen fersk testbruker (ikke `petter@eksempel.test`, for ikke å
logge brukerens egen nettlesersesjon ut ved et passordbytte):
- `curl GET /meg`: "E-post: test-1-8@example.com" vist korrekt.
- Gyldig passordbytte via `POST /api/auth/change-password` (med `Origin`-header, Better
  Auth krever det for POST): `HTTP 200`. Bekreftet tre ting i samme runde: (1) sesjonen
  overlever (`GET /meg` fortsatt `200` med samme cookie), (2) innlogging med GAMMELT
  passord avvises (`401 INVALID_EMAIL_OR_PASSWORD`), (3) innlogging med NYTT passord
  lykkes.
- Feil nåværende passord: `400 INVALID_PASSWORD` — matcher `tolkFeil()`s
  "Feil nåværende passord."
- For kort nytt passord: `400 PASSWORD_TOO_SHORT` — matcher `tolkFeil()`s
  "Det nye passordet er for kort."
Testbruker slettet igjen, `docker compose down` kjørt.

**Rettet etter review (se Review Triage Log):** Intent-teksten over nevner
`revokeOtherSessions: false` — dette er nå SUPERSEDERT av koden, som bruker `true`.
Lest `update-user.mjs` i `better-auth`s kildekode: `revokeOtherSessions: true` sletter
alle sesjoner (inkludert den nåværende) og oppretter umiddelbart en ny sesjon + cookie i
samme svar — nettleseren tar den i bruk automatisk, så brukeren forblir like innlogget som
med `false`, men andre innloggede enheter logges nå ut (vanlig, forventet
sikkerhetspraksis ved passordbytte). AC-en ("jeg forblir innlogget") gjelder fortsatt.
