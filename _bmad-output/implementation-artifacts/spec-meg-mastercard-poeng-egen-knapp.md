---
title: 'Meg -- Mastercard-poengene får sin egen Lagre-knapp'
type: 'feature'
created: '2026-12-06'
status: 'done'
route: 'oneshot'
review_loop_iteration: 0
context: []
---

<frozen-after-approval reason="human-owned intent — do not modify unless human renegotiates">

## Intent

**Problem:** Etter forrige gruppering (se `spec-meg-gruppert-per-kort.md`) lå
Mastercard Premium-poengfeltet fortsatt i et `<fieldset>` INNI `SaldoForm`, og delte
dermed samme "Lagre"-knapp som Trumf-kroner og Bonuspoeng i dag. Anneli ba om:
"lagre-knappen til å lage bonuspoengene på mastercard premium ser ut som den ikke
eksisterer siden samme knapp brukes til trumf" -- feltet så ut til å mangle sin egen
lagringsmekanisme, siden American Express-seksjonen allerede hadde fått sin egen,
tydelige knapp i forrige endring, mens Mastercard ikke hadde fått det samme.

**Approach:** Samme utskillingsmønster som Amex-forbruket fikk i forrige endring:
Mastercard-poengfeltet flyttet HELT UT av `SaldoForm`/`lagreMal()` til en ny, liten,
selvstendig widget (`MastercardPoengForm` + egen server-handling
`lagreMastercardPoeng`) med sin EGEN "Lagre"-knapp, i en egen "Mastercard
Premium"-seksjon på Meg (samme betingelse som før: bare vist når `harFlyPremium` er
sann). `SaldoForm` fortsetter å sende `bonuspoengSiste12Mnd` UENDRET i hvert
`lagreMal()`-kall (samme "sendes uendret"-mønster som de tre andre feltene nå har),
siden `lagreMal()`s signatur krever verdien.

**Aldri:** ikke gjort Mastercard-seksjonens synlighet avhengig av at Mastercard
Premium-kortet faktisk finnes (`harMastercardPremium`) -- bare `harFlyPremium`, samme
betingelse som den opprinnelige fieldseten hadde, ingen ny gating lagt til utover det
som allerede fantes.

</frozen-after-approval>

## Implementation Notes

Implementert direkte (liten endring, ingen dispatch, ingen egen review-runde).

**Nye filer:** `src/app/(app)/meg/mastercard-poeng-handlinger.ts`,
`src/app/(app)/meg/mastercard-poeng-form.tsx`,
`tests/mastercard-poeng-handlinger.test.ts`.

**Endret:** `src/app/(app)/meg/saldo-form.tsx` (fjernet Mastercard-fieldsetet,
`bonuspoengSiste12Mnd` videresendt uendret), `src/app/(app)/meg/page.tsx` (ny
"Mastercard Premium"-seksjon), `tests/meg-page.test.ts` (3 tester
oppdatert/lagt til).

**Verifisering utført av meg:** `npm run lint`/`tsc --noEmit` 0 feil, `npm test`
291/291 (opp fra 287, 4 nye: 3 for `lagreMastercardPoeng` + 1
regresjonstest som bekrefter at `SaldoForm` ikke lenger har egne Mastercard-/
Amex-felt). Docker-verifisering mot EKTE data på `petter@eksempel.test`s konto:
bekreftet HTML viser `<h2>Mastercard Premium</h2>` som egen seksjon (mellom
"Oppdater saldoer" og "American Express"), med `MastercardPoengForm`. Fant
`lagreMastercardPoeng`s server-action-ID i manifestet, kalte den direkte
(`curl -H "Next-Action: <id>"`) — ga `{"ok":true}` og databasen fikk riktig ny
`bonuspoengSiste12Mnd` (80000 for input "80000"), tilbakestilte verdien til `0`
(samme plassholder-verdi som var satt tidligere samme dag) etterpå.
