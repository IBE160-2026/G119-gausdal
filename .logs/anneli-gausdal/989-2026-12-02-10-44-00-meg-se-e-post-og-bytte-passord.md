# Meg: se e-post og bytte passord

## 2026-12-02 kl. 10:44 — Anneli Gausdal

### Oppgave
Anneli testet Hjem og Meg i en ekte nettleser etter Story 1.6/1.7, bekreftet at begge ser
bra ut, og ba om én ny ting på Meg: se hvilken e-post hun er logget inn med, og kunne
bytte passord. Dette var ikke i det opprinnelige epics.md — lagt til som ny Story 1.8
(valgte "egen historie nå" da jeg spurte om rekkefølge/omfang via AskUserQuestion).

### Plan
- Satte `1-6-hjem-med-startsaldo` og `1-7-meg-endre-oppsett-oppdatere-saldoer-og-slette-
  konto` til `done` i `sprint-status.yaml` (Annelis muntlige bekreftelse i nettleseren var
  den manglende manuelle sjekken).
- La til Story 1.8 i `_bmad-output/planning-artifacts/epics.md` (FR-1-utvidelse: se
  e-post, bytte passord) og i `sprint-status.yaml`, oppdaterte `epic-1-context.md`.
- Undersøkte Better Auth (`node_modules/better-auth/dist/api/routes/update-user.mjs`):
  `changePassword`-endepunktet er innebygd i `emailAndPassword`, ingen plugin/migrering
  nødvendig. `krevSesjon()` gir allerede `sesjon.user.email`.
- Skrev en liten "oneshot"-spec (`spec-1-8-meg-se-e-post-og-bytte-passord.md`) — ingen
  intent-gap, ingen migrering, lite omfang — og implementerte direkte selv (ikke
  dispatchet til egen agent, siden oneshot-ruten er for nettopp slike små endringer).

### Resultat
**Ny fil:** `src/app/(app)/meg/bytt-passord-form.tsx` — tre felt (nåværende/nytt/bekreft
passord), kaller Better Auths `authClient.changePassword()` direkte (samme mønster som
`authClient.signUp.email()` i `opprett-konto/page.tsx` — ingen egen Server
Action/`handlinger.ts`). Feilkoder (`INVALID_PASSWORD`, `PASSWORD_TOO_SHORT`,
`PASSWORD_TOO_LONG`) mappet til norske feltfeil.

**Endret:** `src/app/(app)/meg/page.tsx` (ny "Konto"-seksjon: e-post + `ByttPassordForm`,
over "Oppsett"-seksjonen fra Story 1.7), `tests/meg-page.test.ts` (ny mock for
`bytt-passord-form` pga. samme `@/*`-alias-begrensning som `logg-ut-knapp` traff, ny test
for e-post-visning).

`npm run lint`/`tsc --noEmit` 0 feil, `npm test` 49/49 grønt.

**Kjørte én blind-hunter-gjennomgang** (oneshot-rutens forenklede prosess, bare dette
laget) — 8 funn, 3 rettet, 2 utsatt, 3 avvist. Viktigst: fant selv at
`revokeOtherSessions: false` lot andre innloggede enheter forbli innlogget på ubestemt
tid etter et passordbytte — rettet til `true` (lest Better Auths kildekode for å bekrefte
at brukerens EGEN sesjon likevel forblir innlogget, siden Better Auth oppretter en ny
sesjon+cookie i samme svar). Bekreftet selv i Docker med to separate sesjoner ("enhet
1"/"enhet 2" via `curl` med egne cookie-jars): etter bytte på enhet 2 ble enhet 1s sesjon
`null` (utlogget), mens enhet 2 forble innlogget med den nye cookien. Testet også feil
nåværende passord (`400 INVALID_PASSWORD`) og for kort nytt passord
(`400 PASSWORD_TOO_SHORT`) — begge matcher de norske feltfeilene. Testbruker slettet
igjen, `docker compose down` kjørt.

**Landet i 2 commits** på `claude/eager-carson-eldvjj`: d985c75 (funksjonen + test),
fcb43de (spec til `done`, triage-logg, deferred-work, sprint-status). Tidligere i samme
sesjon: en egen liten commit (6305426) for Annelis bekreftelse av Hjem/Meg + Story
1.8-tillegget i epics.md.

Spec-filens `status: 'done'`. `sprint-status.yaml` har `1-8-meg-se-e-post-og-
bytte-passord` på `review` — venter på Annelis egen nettleser-bekreftelse.

### Åpne punkter
- `ByttPassordForm`s egen klient-logikk er utestet (samme `@testing-library`-grense som
  `SaldoForm` i Story 1.7) — se `deferred-work.md`.
- Ikke pushet til GitHub ennå (venter på eksplisitt forespørsel, som alltid).

Speiles i `issues.md`.

**Oppdatering samme dag, kl. 14:39:** Anneli bekreftet selv i en ekte nettleser — byttet
passord på `petter@eksempel.test` (til et nytt, ekte passord hun nå bruker selv). Prøvde
først med to ulike nye passord og fikk riktig feilmelding om at de ikke var like, deretter
et gyldig bytte som lyktes. `1-8-meg-se-e-post-og-bytte-passord` satt til `done` i
`sprint-status.yaml`.
