---
title: 'Companion Ticket og Fly Premium -- progresjonsbarer på Hjem'
type: 'feature'
created: '2026-12-06'
status: 'done'
route: 'oneshot'
review_loop_iteration: 0
context: []
---

<frozen-after-approval reason="human-owned intent — do not modify unless human renegotiates">

## Intent

**Problem:** Companion Ticket/Fly Premium-kortene på Hjem viste bare fremgang som
tekst (f.eks. "45 000 poeng igjen til 125 000."), ikke en visuell bar som
Poengmålets `Fremdriftsbar`. Anneli ba om: "det bør også vises en bar som viser
progresjon på både companion ticket og flypremium. en bar som viser progresjon til
neste companion ticket hvis man allerede har en. og en bar som viser progresjon til
neste nivå på flypremium og nåværende nivå."

**Approach:**
- Ny, enkel ett-segments progresjonsbar i selve `Malkort`-komponenten (valgfri
  `fremgang`-prop: `{ prosent, skjermleserTekst }`) -- ulikt Trumfs tosegment-
  `Fremdriftsbar` (som har en egen "ventende"-del), siden disse to målene ikke har
  noe sammenlignbart mellomsteg.
- Companion Ticket: baren vises BARE når billetten allerede er opptjent (>= 150 000
  kr, se `harOpptjentCompanionTicket`), og viser fremgang mot NESTE grense (300 000
  kr) -- helt i tråd med "hvis man allerede har en". Ny domain-funksjon
  `companionTicketBand` (`src/domain/companion-ticket.ts`) gir gulv/tak for båndet.
- Fly Premium: baren vises ALLTID når Fly Premium er et valgt mål (nivå 1 er "0+",
  alltid oppnådd fra start) -- viser fremgang mot neste nivå. Statusteksten får også
  et "Nivå N."-prefiks, slik at nåværende nivå står skriftlig, ikke bare visuelt. Ny
  domain-funksjon `flyPremiumBand` (`src/domain/fly-premium.ts`) gir nåværende nivå
  (1-4) og gulv/tak for båndet.
- Prosentutregningen (klamping til 0-100 %) skjer i `(app)/page.tsx`, samme
  ansvarsfordeling som `Fremdriftsbar`s `beregnProsenter` -- domenelaget gir bare
  grensene (business-regler), presentasjonslaget regner ut prosent/bredde.

**Aldri:** ikke gjenbrukt `Fremdriftsbar` direkte for disse to -- den er bygget
spesifikt for Trumfs to segmenter (overført/ventende) og har en annen
skjermleser-ordlyd (UX-DR13) som ikke passer her.

</frozen-after-approval>

## Implementation Notes

Implementert direkte (liten endring, ingen dispatch, ingen egen review-runde).

**Endret:** `src/domain/companion-ticket.ts` (+`companionTicketBand`),
`src/domain/fly-premium.ts` (+`flyPremiumBand`), `src/app/components/malkort.tsx`
(valgfri `fremgang`-prop + bar-markup), `src/app/tema.css`
(`.malkort__fremdriftsbar`/`-fylt`), `src/app/(app)/page.tsx` (regner ut og sender
`fremgang` til begge Malkort-instansene, "Nivå N."-prefiks på Fly Premium-teksten),
`tests/domain/companion-ticket.test.ts` (4 nye tester), `tests/domain/
fly-premium.test.ts` (4 nye tester), `tests/hjem-page.test.ts` (4 nye tester: bar
skjult under Companion Ticket-grensen, bar vist over grensen med riktig prosent/
aria-label, Fly Premium-bar midt i et nivå, Fly Premium-bar på høyeste nivå).

**Verifisering utført av meg:** `npm run lint`/`tsc --noEmit` 0 feil, `npm test`
280/280 (opp fra 269, 11 nye). Docker-verifisering mot EKTE data på
`petter@eksempel.test`s konto (som i dag ligger rett over Companion
Ticket-grensen, 152 245 kr brukt på Amex): skrudde kort på `harFlyPremium`/
`bonuspoengSiste12Mnd` til 100 000 for å få et midt-i-nivå-eksempel, bekreftet at
Hjem viste begge barene med korrekt matematikk (Companion Ticket:
`aria-label="152 245 av 300 000 kr brukt på Amex"`, `width:1.497...%`; Fly Premium:
`aria-label="Nivå 2: 100 081 av 125 000 poeng"`, `width:50.162...%` -- begge
regnet for hånd og stemte), tilbakestilte `harFlyPremium`/`bonuspoengSiste12Mnd` til
sine opprinnelige verdier (`false`/`NULL`) etterpå -- ingen varig endring på den
delte kontoen.
