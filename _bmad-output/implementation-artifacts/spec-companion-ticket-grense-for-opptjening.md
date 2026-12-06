---
title: 'Companion Ticket -- ingen billett/utløpsdato før 150 000 kr er nådd'
type: 'feature'
created: '2026-12-06'
status: 'done'
route: 'oneshot'
review_loop_iteration: 0
context: []
---

<frozen-after-approval reason="human-owned intent — do not modify unless human renegotiates">

## Intent

**Problem:** Companion Ticket-utløpsdatoen (se `spec-companion-ticket-utlopsdato.md`)
kunne settes/redigeres på Meg og vises på Hjem uansett hvor mye som faktisk var brukt
på Amex -- selv under 150 000 kr, der ingen billett i det hele tatt er opptjent.
Anneli ba om: "dersom man kommer under grensen på 150 000 kr brukt på american
express, bør det ikke være mulig å legge til utløpsdato, og det bør stå i 'hjem'
'Ingen Companion-ticket opptjent'."

**Approach:**
- Ny, ren domain-funksjon `harOpptjentCompanionTicket(amexForbrukOre)`
  (`src/domain/companion-ticket.ts`) -- ulikt Fly Premiums nivå 1 ("0+", alltid
  oppnådd), er Companion Tickets laveste grense 150 000 kr; under den er INGEN
  billett opptjent, ikke "nivå 0".
- `(app)/page.tsx` (Hjem): hvis forbruket er under 150 000 kr, vises
  "Ingen Companion Ticket opptjent." i stedet for fremgangstekst/utløpsdato.
- `(app)/meg/page.tsx`: henter nå samme Amex-forbrukssum (startverdi +
  `SUM(Kjop.belopOre)` for Amex Elite-kjøp) som Hjem, og skjuler
  `CompanionTicketForm`-seksjonen helt når billetten ikke er opptjent -- selv om
  Companion Ticket er et valgt mål og Amex Elite-kortet finnes.

**Aldri:** ikke fjernet en allerede lagret utløpsdato fra databasen hvis forbruket
senere går under grensen igjen (f.eks. ved å redigere startverdien nedover i
SaldoForm) -- feltet skjules bare fra visning/redigering, ingen automatisk
nullstilling. Et bevisst, enkelt valg; ikke noe Anneli ba om å håndtere.

</frozen-after-approval>

## Implementation Notes

Implementert direkte (liten endring, ingen dispatch, ingen egen review-runde).

**Endret:** `src/domain/companion-ticket.ts` (+`harOpptjentCompanionTicket`),
`tests/domain/companion-ticket.test.ts` (4 nye tester), `src/app/(app)/page.tsx`
(ny gate i `companionTicketStatus`), `src/app/(app)/meg/page.tsx` (ny
`db.kjop.aggregate`-spørring + `kanRedigereCompanionTicketUtlopsdato`-gate),
`tests/hjem-page.test.ts` (1 test omskrevet til ny "mellom grensene"-sjekk, 1 ny test
for "under 150 000 kr", 2 eksisterende utløpsdato-tester flyttet over grensen),
`tests/meg-page.test.ts` (ny `kjop.aggregate`-mock, 2 eksisterende tester justert til
å ligge over grensen, 1 ny test for skjult seksjon under grensen).

**Verifisering utført av meg:** `npm run lint`/`tsc --noEmit` 0 feil, `npm test`
269/269 (opp fra 263, 6 nye). Docker-verifisering mot EKTE data på
`petter@eksempel.test`s konto, som i dag faktisk ligger UNDER grensen (134 054 kr
startverdi + 1 813,57 kr registrerte Amex-kjøp = 135 867,57 kr): bekreftet Hjem viste
"Ingen Companion Ticket opptjent" og at Meg IKKE viste utløpsdato-skjemaet. Satte
`amexForbrukOre` direkte til 160 000 kr midlertidig, bekreftet Hjem viste
"161 813 kr brukt på Amex. 138 186 kr igjen til 300 000 kr. Utløper ..." (en allerede
lagret dato fra tidligere testing kom med, uendret av denne endringen) og at Meg nå
viste skjemaet, tilbakestilte `amexForbrukOre` til sin opprinnelige verdi etterpå --
ingen varig endring utover det som allerede var der.
