---
title: 'Rette og slette et kjøp'
type: 'feature'
created: '2026-12-04'
status: 'done'
route: ''
review_loop_iteration: 0
context: []
---

<frozen-after-approval reason="human-owned intent — do not modify unless human renegotiates">

## Intent

**Problem:** Et feilregistrert kjøp (feil beløp, butikk, kort eller dato) kan ikke
rettes eller slettes -- Story 2.5s `Kjopsrad` er bevisst ikke trykkbar (dens egne
Boundaries sa "Kjøp-detalj er Story 2.6s ansvar").

**Approach:** Ny rute `(app)/kjop/[id]/page.tsx` (INNENFOR `(app)`-rutegruppen --
beholder fanelinjen, ulikt `/oppsett`/`/registrer-kjop`, siden dette er et "boret ned i
en liste"-mønster, ikke en fokusert flyt). `Kjopsrad` blir nå en lenke dit. Siden viser et
redigeringsskjema (samme felt som `registrer-kjop-form.tsx`: beløp, butikk, kort, dato,
Trippel-Trumf, forhåndsutfylt) og en "Slett kjøp"-knapp som åpner en ny, liten
gjenbrukbar `Bekreftelsesark`-komponent (DESIGN.mds "bunnark" for sletting -- forenklet
til en innebygd bekreftelsesblokk, ikke en ekte bunnark-overlegg, samme forenklings-valg
som Story 2.4 gjorde for butikk-/kortvalg). Lagring og sletting skjer via nye
server-handlinger som begge sjekker at kjøpet faktisk tilhører innlogget bruker FØR noe
endres (NFR-9/AR-8 -- uten dette kunne én bruker redigert/slettet en annen brukers kjøp
ved å gjette en id). Redigering slår opp AKTIV sats på nytt (ikke kjøpets opprinnelige
`sats_id`) og regner Poengtransaksjonene på nytt i én transaksjon. `hentAktivSats()` +
kort-til-sats-oppslaget trekkes ut fra `registrer-kjop/handlinger.ts` til en delt fil,
gjenbrukt av begge handlingene (må forbli identisk, ulikt Story 2.5s bevisst dupliserte
poeng-sum-hjelper).

## Boundaries & Constraints

**Always:**
- BEGGE nye server-handlinger (`redigerKjop`, `slettKjop`) slår opp kjøpet og sjekker
  `kjop.brukerId === sesjon.user.id` FØR noe leses/skrives videre -- returnerer en feil
  (ikke et unntak) hvis det ikke stemmer. Dette er den eneste beskyttelsen mot at en
  bruker redigerer/sletter en annen brukers kjøp.
- Redigering: slå opp AKTIV sats på nytt for valgt kort og Trumf (samme
  `hentAktivSats()`-logikk som `lagreKjop` -- nå delt, ikke duplisert), ikke kjøpets
  gamle `sats_id`. Slett de to gamle `Poengtransaksjon`-radene og lag to nye, i én
  `db.$transaction` sammen med selve `Kjop`-oppdateringen (AR-6).
- Sletting: `Kjop`-raden slettes; `Poengtransaksjon`-radene følger med via den
  eksisterende `onDelete: Cascade` (ingen ny migrering nødvendig).
- `/kjop/[id]` ligger INNENFOR `(app)`-rutegruppen -- fanelinjen vises, ingen egen
  `krevFullfortOppsett()`-sjekk nødvendig (dekket av `(app)/layout.tsx` allerede).
- Etter vellykket redigering ELLER sletting: tilbake til `/kjop` (listen), slik at de nye
  tallene er synlige der og på Hjem.

**Never:**
- Ikke bygg en ekte bunnark-overlegg (sveip-ned, backdrop, fokus-felle) --
  `Bekreftelsesark` er en enkel, innebygd bekreftelsesblokk (Avbryt/Slett-knapper),
  samme forenklingsnivå som Story 2.4s butikk-/kortvalg.
- Ikke la `domain/` gjøre databaseoppslag -- `beregnKortpoeng`/`beregnTrumfBonusOre`/
  `beregnTrumfPoeng` gjenbrukes helt uendret.
- Ikke bygg en egen "angre sletting" -- sletting er permanent i v1.

## I/O & Edge-Case Matrix

| Scenario | Input / State | Expected Output / Behavior | Error Handling |
|---|---|---|---|
| Gyldig redigering | Endre beløp fra 450 til 500 kr | `Kjop` oppdatert, gamle Poengtransaksjoner slettet, nye laget med aktiv sats | N/A |
| Sletting, bekreftet | Trykk "Slett kjøp" -> "Slett" i bekreftelsesarket | `Kjop` + `Poengtransaksjoner` slettet, tilbake til `/kjop` | N/A |
| Sletting, avbrutt | Trykk "Slett kjøp" -> "Avbryt" | Ingenting slettet, bekreftelsesarket lukkes | N/A |
| Sats endret siden lagring | Endre kjøpet etter at en sats er oppdatert i `SATS_SEED` | Nye transaksjoner bruker DEN NYE satsen, `sats_id` peker på den | N/A |
| Forsøk på å redigere/slette et kjøp som ikke er mitt | Gjettet `id` fra en annen bruker | Feil returnert, ingenting endret/slettet | `{ ok: false, feil: { generell: ... } }` |
| Ugyldig input ved redigering | Tomt beløp/butikk | Feltfeil, ingenting lagret | Samme mønster som `lagreKjop` |

</frozen-after-approval>

## Code Map

- `src/app/registrer-kjop/sats.ts` (ny) -- `hentAktivSats()`,
  `KORT_KODE_TIL_SATS_KILDE`, `TRUMF_SATS_KILDE` flyttet ut av
  `registrer-kjop/handlinger.ts` (som nå importerer dem derfra uendret) for gjenbruk fra
  `(app)/kjop/[id]/handlinger.ts`.
- `src/app/(app)/kjop/[id]/page.tsx` (ny) -- henter kjøpet (`db.kjop.findUnique`),
  verifiserer `brukerId`, 404/redirect til `/kjop` hvis ikke funnet/ikke eid, rendrer
  `RedigerKjopForm`.
- `src/app/(app)/kjop/[id]/rediger-kjop-form.tsx` (ny, client) -- samme feltmønster som
  `registrer-kjop-form.tsx` (forhåndsutfylt), pluss en "Slett kjøp"-knapp som viser
  `Bekreftelsesark`.
- `src/app/(app)/kjop/[id]/handlinger.ts` (ny) -- `redigerKjop(kjopId, input)` og
  `slettKjop(kjopId)`, begge med eierskaps-sjekk først (Boundaries).
- `src/app/components/bekreftelsesark.tsx` (ny) -- generisk `Bekreftelsesark`:
  tittel/melding + Avbryt/Slett-knapper (`--farge-danger` på Slett). Gjenbrukbar for en
  fremtidig "Slett konto" (utsatt historie).
- `src/app/components/kjopsrad.tsx` -- blir en lenke til `/kjop/{id}` (ny `id`-prop),
  `<li>` pakker nå en `<Link>` i stedet for bare tekst (fjerner Story 2.5s "ingen rad er
  en lenke"-begrensning, som eksplisitt var scoped til DENNE historien).
- `src/app/tema.css` -- ny `.knapp-fare` (fylt `--farge-danger`) og
  `.bekreftelsesark*`-klasser.
- `src/app/registrer-kjop/handlinger.ts` -- oppdater import til å bruke den delte
  `sats.ts` i stedet for sin egen `hentAktivSats`/`KORT_KODE_TIL_SATS_KILDE` (ren
  refaktorering, uendret oppførsel).

## Tasks & Acceptance

**Execution:**
- [x] `src/app/registrer-kjop/sats.ts` (ny) -- trekk ut delt sats-oppslag -- AR-6.
- [x] `src/app/registrer-kjop/handlinger.ts` -- bruk den delte filen (refaktorering).
- [x] `src/app/(app)/kjop/[id]/{page,rediger-kjop-form,handlinger}.tsx/.ts` (nye) --
  FR-10, AR-6, NFR-9/AR-8.
- [x] `src/app/components/bekreftelsesark.tsx` (ny) -- UX-DR10.
- [x] `src/app/components/kjopsrad.tsx` -- gjør raden til en lenke.
- [x] `src/app/tema.css` -- `.knapp-fare` + `.bekreftelsesark*`.

**Acceptance Criteria:**
- Given jeg åpner et kjøp fra listen, when jeg endrer felt og lagrer, then
  poengtransaksjonene regnes på nytt i én transaksjon med aktiv sats, og listen/Hjem
  viser nye tall (FR-10, AR-6).
- Given jeg åpner et kjøp, when jeg velger Slett og bekrefter, then kjøpet og
  transaksjonene slettes, og Hjem regnes på nytt (FR-10, UX-DR10).
- Given satsene er endret siden kjøpet ble lagret, when jeg endrer kjøpet, then nye
  transaksjoner bruker aktiv sats, og `sats_id` viser hvilken (AR-6).
- Given et kjøp som ikke tilhører meg, when jeg prøver å redigere/slette det (direkte
  kall), then ingenting endres (NFR-9/AR-8).

## Implementation Notes

- Validering + poengberegning (butikk-/kort-/sats-oppslag,
  `beregnKortpoeng`/`beregnTrumfBonusOre`/`beregnTrumfPoeng`) ble trukket ut til en
  NY delt fil `src/app/registrer-kjop/kjop-validering.ts` (`validerOgBeregnKjop`),
  utover det opprinnelige Code Map-forslaget om bare å dele `sats.ts` -- vurdert og
  akseptert: denne logikken MÅTTE forbli identisk mellom lagring og redigering (se
  Intent), så deling var tryggere enn duplisering.
- `validerOgBeregnKjop` fikk en tredje, valgfri parameter `ekstraTillattKortId` (kun
  brukt av `redigerKjop`, aldri av `lagreKjop`) -- se Review Triage Log #1. Uten
  denne ville et kjøp blitt en permanent blindgate å redigere hvis brukeren hadde
  byttet bort fra kortet som opprinnelig ble brukt.
- `(app)/kjop/[id]/page.tsx` bygger kort-lista til skjemaet som brukerens nåværende
  `BrukerKort` PLUSS kjøpets eget, lagrede kort hvis det ikke lenger er blant dem --
  slik vises og forhåndsvelges alltid riktig kort, selv om brukeren ikke "har" det
  lenger i oppsettet.
- `tx.kjop.update`/`db.kjop.delete` filtrerer nå på `{ id, brukerId }` i selve
  `where`-objektet (ikke bare den tidligere separate eierskaps-sjekken) -- ekstra
  forsvar-i-dybden (NFR-9/AR-8).
- Samme feiltekst (`IKKE_FUNNET_FEIL`) uansett om et kjøp ikke finnes ELLER tilhører
  en annen bruker -- unngår å lekke at en id faktisk eksisterer. Samme feil brukes nå
  også når Prisma kaster P2025 ("record not found") midt i en redigering/sletting
  (TOCTOU: kjøpet slettet fra en annen fane i mellomtiden).
- `Bekreftelsesark` fikk `'use client'` + minimal fokushåndtering (fokus inn ved
  åpning via `tabIndex={-1}` på rota, fokus tilbake til "Slett kjøp"-knappen ved
  Avbryt) -- fortsatt IKKE en fokus-felle/ekte bunnark-overlegg (Boundaries uendret).
- Redigerings-suksess navigerer nå direkte til `/kjop` (samme mønster som sletting),
  ikke en egen bekreftelsesskjerm på siden -- retter opp et avvik fra Boundaries som
  ble funnet i reviewen (se under).

## Spec Change Log

Ingen endringer i selve spec-teksten denne runden -- alle funn var implementasjonsgap,
ikke feil i spec-ens Intent/Boundaries/AC.

## Review Triage Log

3 parallelle gjennomganger (blind-hunter, edge-case-hunter, verification-gap) mot hele
diffen, 16 unike funn. Alle verifisert av orkestratoren mot koden før triage.

**Patchet (10):**
1. [Høy] Redigering av ethvert felt ble en permanent blindgate hvis brukeren hadde
   byttet kortoppsett siden kjøpet -- fikset med `ekstraTillattKortId` (se
   Implementation Notes) + ny test.
2. [Høy] Vellykket redigering navigerte ikke automatisk til `/kjop`, i strid med
   Boundaries' eksplisitte "Always" -- fikset.
3. [Medium] Lagre og Slett var ikke gjensidig utelukkende (racefare) -- delt
   `noenAksjonVenter`-tilstand deaktiverer nå begge sett med knapper samtidig.
4. [Medium] TOCTOU (kjøpet slettet fra en annen fane midt i redigering) ga en
   misvisende generisk feilmelding -- Prismas P2025 fanges nå spesifikt.
5. [Medium] `Bekreftelsesark`s `role="alertdialog"` hadde ingen fokushåndtering --
   minimal fokus inn/ut lagt til (se Implementation Notes).
6. [Lav-medium] Case-sensitiv butikk-match ved forhåndsutfylling kunne feilaktig vise
   "Annen butikk" for et av de ni faste navnene -- nå case-insensitiv, kanonisk streng
   brukt.
7. [Lav] Ubrukt `poengtransaksjoner: true`-include i `(app)/kjop/[id]/page.tsx`
   fjernet.
8. [Lav, forsvar-i-dybden] `brukerId` lagt inn i selve skrivekallenes `where`, ikke
   bare den separate eierskaps-sjekken.
9. [Test] Ny assertion som faktisk beviser `deleteMany` kjører FØR `createMany` i
   redigeringens transaksjon (ikke bare at begge ble kalt).
10. [Test] Ny test for "sats endret siden lagring" som dekker TRUMF-siden (forrige
    test dekket bare KORTPOENG).

**Utsatt til `deferred-work.md` (2, kodebase-brede, ikke en regresjon fra denne
historien):**
- Mangel på feil-logging (`console.error`) i catch-blokker -- pre-eksisterende mønster
  i hele kodebasen siden `lagreKjop` (Story 2.4), ikke noe denne historien innførte.
- Ingen DOM-interaksjonstest-infrastruktur (`@testing-library/*`/jsdom) -- bekreftet at
  HELE prosjektet mangler dette i dag, ikke noe som skal løses i én historie. Manuell
  nettleser-verifisering (se Verification) er fallbacken for klikk-/navigasjonslogikk.

**Avvist (2):**
- "Dobbel-innsending av samme knapp kun klientside-beskyttet" -- bekreftet identisk
  med eksisterende `RegistrerKjopForm`-mønster, ingen ny regresjon.
- "Ubrukt `kort: true`-include" -- ble faktisk brukt etter Patch 1 (historisk-kort-
  fiksen), så feil premiss etter patching.

## Verification

**Commands:**
- `npm run lint` -- 0 feil.
- `npx tsc --noEmit` -- 0 feil.
- `npm test` -- eksisterende tester grønt, pluss nye.
- `docker compose up --build` + to testbrukere: rediger et kjøp (bekreft ny sats brukt
  hvis endret), slett et kjøp, og bekreft at bruker B ikke kan redigere/slette bruker As
  kjøp via et direkte handlings-kall med bruker As kjøps-id.

**Manual checks (if no CLI):**
- Åpne et kjøp fra Kjøp-listen i nettleser, rediger, slett, bekreft at
  bekreftelsesarket faktisk krever et trykk på "Slett" før noe skjer.
