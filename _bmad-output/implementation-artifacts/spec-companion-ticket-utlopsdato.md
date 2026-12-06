---
title: 'Companion Ticket -- utløpsdato redigerbar på Meg, vist på Hjem'
type: 'feature'
created: '2026-12-06'
status: 'done'
route: 'oneshot'
review_loop_iteration: 0
context: []
---

<frozen-after-approval reason="human-owned intent — do not modify unless human renegotiates">

## Intent

**Problem:** Companion Ticket-sporingen (se `spec-companion-ticket-og-fly-premium-
sporing.md`) viste en fast "Utløpsdato er ikke satt ennå."-tekst på Hjem -- feltet
fantes ikke noe sted brukeren kunne faktisk sette det. Anneli ba om: "man bør jo også
kunne legge til utløpsdato på siden 'meg' slik at dette også vises på hjem."

**Approach:**
- Nytt felt `companionTicketUtlopsdato DateTime?` på `BrukerProfil` (nullable, ekte
  Prisma-migrering).
- Egen, liten server-handling `lagreCompanionTicketUtlopsdato` (`(app)/meg/
  companion-ticket-handlinger.ts`) -- IKKE bolted inn i `oppsett/mal/handlinger.ts`s
  `lagreMal()`, som også brukes av onboardingen. Tom streng fjerner datoen (gyldig
  valg, f.eks. billetten er innløst/mistet); ellers valideres mot samme `DATO_FORMAT`
  (yyyy-mm-dd) som Registrer kjøp bruker, og tolkes som UTC-midnatt (samme mønster som
  `Kjop.kjopsdato`).
- Egen, liten klientkomponent `CompanionTicketForm` (`(app)/meg/
  companion-ticket-form.tsx`) -- samme feltfeil-/`router.refresh()`-mønster som
  `SaldoForm`/`ByttPassordForm`. Vises på Meg bare når `visCompanionTicket` er sann
  (samme re-sjekk mot faktiske BrukerKort-rader som resten av siden).
- `(app)/page.tsx` (Hjem): `companionTicketStatus` bygger nå en `utlopsdatoTekst` fra
  det faktiske feltet ("Utløper {dato}." eller "Utløpsdato er ikke satt ennå."), i
  stedet for den tidligere faste teksten.

**Aldri:** ikke lagt utløpsdatoen inn i `SaldoForm`/`lagreMal()` -- den deles med
onboardingen (`/oppsett/mal`), og en endring der ville økt regresjonsrisikoen på en
allerede gjennomgått flyt uten grunn.

</frozen-after-approval>

## Implementation Notes

Implementert direkte (liten endring, ingen dispatch, ingen egen review-runde).

**Nye filer:** `src/app/(app)/meg/companion-ticket-handlinger.ts`,
`src/app/(app)/meg/companion-ticket-form.tsx`,
`tests/companion-ticket-handlinger.test.ts`.

**Endret:** `prisma/schema.prisma` (+`companionTicketUtlopsdato`), ny migrering
`prisma/migrations/20261206123524_legg_til_companion_ticket_utlopsdato/`,
`src/app/(app)/meg/page.tsx` (ny seksjon + `datoTilStreng`-hjelpefunksjon, samme
UTC-tolkning som `(app)/kjop/[id]/page.tsx`s egen), `src/app/(app)/page.tsx`
(`utlopsdatoTekst` i `companionTicketStatus`), `tests/meg-page.test.ts` (3 nye
tester: viser/skjuler seksjonen, `companionTicketUtlopsdato: null` lagt til
`BRUKER_PROFIL_BASE` for å unngå krasj), `tests/hjem-page.test.ts` (2 nye tester:
viser faktisk dato / "ikke satt ennå").

**Verifisering utført av meg:** `npm run lint`/`tsc --noEmit` 0 feil, `npm test`
263/263 (opp fra 255, 8 nye: 4 for server-handlingen + 3 for Meg-seksjonen + 2 for
Hjem-teksten -- én av disse 9 var allerede talt i forrige spec). Docker-verifisering
mot EKTE data på `petter@eksempel.test`s konto: logget inn via `/api/auth/sign-in/
email`, bekreftet Hjem viste "Utløpsdato er ikke satt ennå." før endring, satte
datoen direkte i databasen (simulerer skjemalagring), bekreftet Hjem viste "Utløper
15. mars 2027." og at Meg-siden viste `value="2027-03-15"` i skjemaet, tilbakestilte
feltet til `NULL` etterpå -- ingen varig endring på den delte kontoen utover det som
allerede var der.
