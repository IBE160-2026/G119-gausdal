# Meg — saldo-felt gruppert per kort

## 2026-12-06 kl. 17:00 — Anneli Gausdal

### Oppgave
Anneli ba om: "på meg-siden bør informasjon som skal skrives inn også deles inn i
mastercard og american express. informasjonen man fyller inn som omhandler american
express (companion ticket) bør være for seg selv sammen med boksen for
utløpsdato." Megs startverdi-felt lå flate i én liste i `SaldoForm`, og Companion
Ticket-utløpsdatoen lå i en helt separat seksjon under.

### Plan
Se `_bmad-output/implementation-artifacts/spec-meg-gruppert-per-kort.md`. Fly
Premium-poengfeltet (Mastercard) flyttet inn i et eget `<fieldset>` i `SaldoForm`.
Amex-forbruket flyttet helt ut til en ny, selvstendig `AmexForbrukForm` +
`lagreAmexForbruk`-handling (egen handling, ikke en utvidelse av den delte
`lagreMal()` — samme begrunnelse som `CompanionTicketForm` allerede bruker), samlet
med `CompanionTicketForm` under en ny "American Express (Amex Elite)"-seksjon.
Vurderte og avviste en alternativ design der Amex-forbruket ble redigerbart fra TO
steder samtidig (SaldoForm + ny widget) — det ville gitt en reell staleness-bug
siden SaldoForms React-state ikke oppdateres av en annen widgets `router.refresh()`
uten remount.

### Resultat
`npm run lint`/`tsc --noEmit` 0 feil, `npm test` 287/287 (opp fra 281, 6 nye: 3 for
`lagreAmexForbruk` + 3 for Meg-sidens nye gruppering).

Docker-verifisering mot EKTE data på `petter@eksempel.test`s konto: bekreftet HTML
viser `<h2>American Express (Amex Elite)</h2>` med Amex-forbruk-feltet OG Companion
Ticket-utløpsdatoen samlet, og `<legend>Mastercard Premium</legend>` rundt Fly
Premium-poengfeltet i "Oppdater saldoer". Fant `lagreAmexForbruk`s server-action-ID i
manifestet, kalte den direkte (`curl -H "Next-Action: <id>"`) — ga `{"ok":true}` og
riktig ny verdi i databasen, tilbakestilte verdien til sin opprinnelige etterpå.

**Landet i 2 commits** på `claude/eager-carson-eldvjj`: 121c506 (koden + tester),
25b1cfa (spec til `done`).

### Åpne punkter
- Anneli bør selv bekrefte i en ekte nettleser at grupperingen ser riktig ut (to
  separate "Lagre"-knapper under "American Express"-seksjonen — én for
  Amex-forbruket, én for utløpsdatoen — er forventet, ikke en feil).
- Ikke pushet til GitHub ennå.

Speiles i `issues.md`.

## 2026-12-06 kl. 17:05 — Anneli Gausdal

### Oppgave
Fortsettelse: "lagre-knappen til å lage bonuspoengene på mastercard premium ser ut
som den ikke eksisterer siden samme knapp brukes til trumf." Mastercard
Premium-poengfeltet lå fortsatt i et `<fieldset>` inni `SaldoForm` fra forrige
endring, og delte dermed knapp med Trumf-kroner/Bonuspoeng i dag — ulikt American
Express-seksjonen, som allerede hadde fått sin egen, tydelige knapp.

### Plan
Se `_bmad-output/implementation-artifacts/spec-meg-mastercard-poeng-egen-knapp.md`.
Samme utskillingsmønster som Amex-forbruket fikk: ny, selvstendig
`MastercardPoengForm` + `lagreMastercardPoeng`-handling, egen "Mastercard
Premium"-seksjon med egen "Lagre"-knapp, samme `harFlyPremium`-betingelse som før.

### Resultat
`npm run lint`/`tsc --noEmit` 0 feil, `npm test` 291/291 (opp fra 287, 4 nye).

Docker-verifisering mot EKTE data på `petter@eksempel.test`s konto: bekreftet HTML
viser `<h2>Mastercard Premium</h2>` som egen seksjon mellom "Oppdater saldoer" og
"American Express". Fant `lagreMastercardPoeng`s server-action-ID i manifestet,
kalte den direkte — ga `{"ok":true}` og riktig ny verdi i databasen, tilbakestilte
verdien til `0` (plassholderen fra tidligere samme dag) etterpå.

**Landet i 2 commits** på `claude/eager-carson-eldvjj`: 885a4af (koden + tester),
3dde720 (spec til `done`).

### Åpne punkter
- Anneli bør selv bekrefte i en ekte nettleser at Mastercard Premium-seksjonen nå
  har en tydelig egen "Lagre"-knapp som fungerer som forventet.
- Ikke pushet til GitHub ennå.

Speiles i `issues.md`.
