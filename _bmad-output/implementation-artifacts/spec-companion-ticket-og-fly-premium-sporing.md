---
title: 'Companion Ticket og Fly Premium -- faktisk sporing'
type: 'feature'
created: '2026-12-06'
status: 'done'
route: 'oneshot'
review_loop_iteration: 0
context: []
---

<frozen-after-approval reason="human-owned intent — do not modify unless human renegotiates">

## Intent

**Problem:** Anneli endret Amex-forbruket til over 150 000 kr i `/oppsett/mal` og
fant at Companion Ticket-kortet på Hjem fortsatt bare viste en fast "Spores. Ingen
utløpsdato registrert ennå."-tekst -- ingen faktisk fremgang. Hun ba om at begge mål
skal spores og vokse etter hvert som kjøp registreres: Companion Ticket i KRONER
brukt på Amex (ikke poeng), Fly Premium i BONUSPOENG opptjent med Mastercard Premium,
mot fire nivåer (0/75 000/125 000/200 000 -- allerede dekket av den eksisterende
`nermesteFlyPremiumNiva`). Hun merket selv at ekte Amex-forbruk kan være høyere enn
det appen registrerer (Amex brukes steder appen ikke dekker) -- akseptert, bevisst
avgrensning, en senere oppdatering hvis appen videreutvikles.

**Approach:**
- Ny, ren domain-funksjon `nermesteCompanionTicketGrense` (`src/domain/
  companion-ticket.ts`), nøyaktig samme mønster som den eksisterende
  `nermesteFlyPremiumNiva` (`fly-premium.ts`) -- finner nærmeste grense (150 000 eller
  300 000 kr, i øre) på eller over nåværende forbruk.
- `(app)/page.tsx`: Companion Ticket-forbruket = `amexForbrukOre`-startverdien PLUSS
  `SUM(Kjop.belopOre)` for alle registrerte kjøp gjort med Amex Elite (AR-6: aldri
  regnet om fra kjøpshistorikken på nytt utenom selve summeringen, samme filosofi som
  "poeng nå"). Fly Premium-poengene = `bonuspoengSiste12Mnd`-startverdien PLUSS
  `SUM(Poengtransaksjon.poeng)` (kilde KORT) for registrerte kjøp gjort med
  Mastercard Premium -- filtrert via Prisma-relasjonen (`kort: { kode }`), ikke et
  eget, sekvensielt kort-oppslag.
- Status-tekstene følger samme mønster som Fly Premiums eksisterende
  "X poeng igjen til Y."/"Du har nådd Y poeng.", men i kroner og med en kort setning
  om at utløpsdato fortsatt ikke spores (sant, FR-19s dato-del er ikke bygget).

**Aldri:** ikke forsøkt å reflektere EKTE Amex-/Mastercard-forbruk utenfor appen --
bare det som faktisk er registrert i appen (startverdi + registrerte kjøp), en
eksplisitt akseptert avgrensning Anneli selv pekte på.

</frozen-after-approval>

## Implementation Notes

Implementert direkte (liten endring, ingen dispatch, ingen egen review-runde).

**Nye filer:** `src/domain/companion-ticket.ts`, `tests/domain/companion-ticket.test.ts`.
**Endret:** `src/app/(app)/page.tsx` (to nye parallelle aggregat-kall, ny
`companionTicketStatus`-logikk, `flyPremiumStatus` utvidet til å inkludere registrerte
Mastercard-kjøp), `tests/hjem-page.test.ts` (nytt `kjop.aggregate`-mock, 4 nye tester).

**Verifisering utført av meg:** regnet gjennom grenseverdiene for hånd før koden ble
skrevet. `npm run lint`/`tsc --noEmit` 0 feil, `npm test` 255/255 (opp fra 247, 8 nye:
4 domain-tester + 4 Hjem-tester). Egen Docker-verifisering mot EKTE data på
`petter@eksempel.test`s faktiske konto (som allerede hadde et `amexForbrukOre` over
150 000 kr fra Annelis egen testing): Hjem viste korrekt
"180 440 kr brukt på Amex. 119 560 kr igjen til 300 000 kr." (startverdi + registrerte
Amex-kjøp summert riktig). Skrudde kort på `harFlyPremium`/`bonuspoengSiste12Mnd` for å
bekrefte Fly Premium-sporingen også fungerer end-to-end, tilbakestilte begge feltene
til sin opprinnelige verdi (`false`/`null`) etterpå -- ingen varig endring på
kontoen utover det Anneli selv allerede hadde satt.