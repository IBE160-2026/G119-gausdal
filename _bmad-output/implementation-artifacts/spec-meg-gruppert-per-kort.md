---
title: 'Meg -- saldo-felt gruppert per kort (Mastercard/American Express)'
type: 'feature'
created: '2026-12-06'
status: 'done'
route: 'oneshot'
review_loop_iteration: 0
context: []
---

<frozen-after-approval reason="human-owned intent — do not modify unless human renegotiates">

## Intent

**Problem:** Megs startverdi-felt (Bonuspoeng i dag, Fly Premium-poeng, Amex-forbruk,
Trumf-kroner) lå alle flate i én liste i `SaldoForm`, og Companion
Ticket-utløpsdatoen lå i en helt separat seksjon under. Anneli ba om: "på meg-siden
bør informasjon som skal skrives inn også deles inn i mastercard og american
express. informasjonen man fyller inn som omhandler american express (companion
ticket) bør være for seg selv sammen med boksen for utløpsdato."

**Approach:**
- `SaldoForm`: Fly Premium-poengfeltet (Mastercard Premium-relatert) flyttet inn i
  et eget `<fieldset><legend>Mastercard Premium</legend>` -- samme betingelse
  (`harFlyPremium`) som før, bare ny visuell gruppering, ingen endring i lagringen
  (fortsatt én `lagreMal()`-kall for hele skjemaet).
- Amex-forbruket flyttet HELT UT av `SaldoForm`/`lagreMal()` til en ny, liten,
  selvstendig widget (`AmexForbrukForm` + egen server-handling
  `lagreAmexForbruk`) -- samme "egen handling i stedet for å utvide den delte
  onboardingshandlingen"-begrunnelse som `CompanionTicketForm` allerede bruker.
  `SaldoForm` fortsetter å sende `amexForbrukOre` UENDRET i hvert `lagreMal()`-kall
  (samme "sendes uendret"-mønster som `poengmal`/`harCompanionTicket`/
  `harFlyPremium` allerede har), siden `lagreMal()`s signatur krever verdien, selv
  om feltet ikke lenger er redigerbart der.
- `(app)/meg/page.tsx`: ny "American Express (Amex Elite)"-seksjon som inneholder
  BÅDE `AmexForbrukForm` OG (betinget, som før) `CompanionTicketForm` -- "sammen med
  boksen for utløpsdato", akkurat som bedt om. `AmexForbrukForm` vises alltid
  (uendret fra tidligere, der Amex-forbruk-feltet heller ikke var gatet på om
  Companion Ticket var valgt som mål).

**Aldri:** ikke splittet `amexForbrukOre`s lagring mellom to SAMTIDIGE
redigeringsflater (det ville gitt en reell staleness-bug: `SaldoForm` holder egen
React-state initialisert fra server-props, som IKKE oppdateres av en annens
`router.refresh()` uten remount) -- feltet er nå redigerbart ett sted
(`AmexForbrukForm`), og `SaldoForm` bare videresender den lagrede verdien uendret,
samme etablerte mønster som de tre andre "sendes uendret"-feltene.

</frozen-after-approval>

## Implementation Notes

Implementert direkte (liten endring, ingen dispatch, ingen egen review-runde).

**Nye filer:** `src/app/(app)/meg/amex-forbruk-handlinger.ts`,
`src/app/(app)/meg/amex-forbruk-form.tsx`, `tests/amex-forbruk-handlinger.test.ts`.

**Endret:** `src/app/(app)/meg/saldo-form.tsx` (fjernet Amex-feltet, lagt
`<fieldset>` rundt Mastercard-feltet, `amexForbrukOre` videresendt uendret),
`src/app/(app)/meg/page.tsx` (ny "American Express (Amex Elite)"-seksjon med
`AmexForbrukForm` + `CompanionTicketForm` samlet), `tests/meg-page.test.ts` (4 nye
tester).

**Verifisering utført av meg:** `npm run lint`/`tsc --noEmit` 0 feil, `npm test`
287/287 (opp fra 281, 6 nye: 3 for `lagreAmexForbruk` + 3 for Meg-sidens nye
gruppering). Docker-verifisering mot EKTE data på `petter@eksempel.test`s konto:
bekreftet HTML viser `<h2>American Express (Amex Elite)</h2>` med Amex-forbruk-
feltet OG Companion Ticket-utløpsdatoen samlet, og `<legend>Mastercard Premium</
legend>` rundt Fly Premium-poengfeltet i "Oppdater saldoer". Fant `lagreAmexForbruk`s
server-action-ID i `.next/server/server-reference-manifest.json`, kalte den direkte
med `curl -H "Next-Action: <id>"` -- ga `{"ok":true}` og databasen fikk riktig ny
`amexForbrukOre` (160050 øre for input "1600,50"), tilbakestilte verdien til sin
opprinnelige (15043200 øre) etterpå.
