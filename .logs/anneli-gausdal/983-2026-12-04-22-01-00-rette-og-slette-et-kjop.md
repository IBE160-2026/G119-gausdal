# Rette og slette et kjøp

## 2026-12-04 kl. 22:01 — Anneli Gausdal

### Oppgave
Implementere `_bmad-output/implementation-artifacts/spec-2-6-rette-og-slette-et-kjop.md`
(Story 2.6, siste i Epic 2): åpne et kjøp fra Kjøp-listen, rette beløp/butikk/kort/dato/
Trippel-Trumf, eller slette det. Redigering skal regne poeng på nytt med AKTIV sats
(ikke den satsen som gjaldt da kjøpet først ble lagret), og ingen bruker skal kunne
redigere/slette en annen brukers kjøp.

### Plan
- Ny rute `(app)/kjop/[id]/page.tsx` INNENFOR `(app)`-rutegruppen (beholder fanelinjen).
- `Kjopsrad` (Story 2.5) blir en lenke dit.
- Delt validering/poengberegning trukket ut fra `registrer-kjop/handlinger.ts` til en ny
  `registrer-kjop/kjop-validering.ts` (`validerOgBeregnKjop`), gjenbrukt uendret av en ny
  `redigerKjop()` — de MÅ forbli identiske mellom lagring og redigering.
- Ny `slettKjop()` — `onDelete: Cascade` tar `Poengtransaksjon`-radene automatisk.
- Begge nye handlinger sjekker `kjop.brukerId === sesjon.user.id` FØR noe leses/skrives.
- Ny, generisk `Bekreftelsesark`-komponent for slette-bekreftelse (DESIGN.mds "bunnark",
  forenklet til en innebygd blokk — ikke en ekte overlegg, samme forenkling som
  Story 2.4 gjorde for butikk-/kortvalg).
- Ingen ny migrering nødvendig (cascade-delete fantes allerede fra Story 2.4).

### Resultat
**Implementering** (dispatchet til egen agent, verifisert selv): nye filer
`registrer-kjop/sats.ts`, `registrer-kjop/kjop-validering.ts`, `(app)/kjop/[id]/
{page,handlinger,rediger-kjop-form}`, `components/bekreftelsesark.tsx`; endret
`registrer-kjop/handlinger.ts` (nå tynn wrapper om delt validering), `components/
kjopsrad.tsx` (ny `id`-prop + lenke), `(app)/kjop/page.tsx`/`registrer-kjop/page.tsx`
(ny prop), `tema.css` (`.knapp-fare` — FØRSTE bruk av `--farge-danger` — og
`.bekreftelsesark*`).

**Egen verifisering (før review):** `npm run lint`/`tsc --noEmit` 0 feil, `npm test`
165/165. Egen HTTP-nivå Docker-test (ikke bare agentens egenrapport): to ekte
testbrukere via Better Auths sign-up-endepunkt, ett kjøp seedet direkte i databasen —
bekreftet at bruker B omdirigeres til `/kjop` når hun henter bruker As
kjøpsdetalj-side, mens bruker A selv ser riktig forhåndsutfylt skjema.

**3 parallelle gjennomganger (blind-hunter, edge-case-hunter, verification-gap), 16
unike funn, alle selv verifisert mot koden før triage:**

**Patchet (10):** Viktigst — redigering av ET ANNET felt (f.eks. bare beløpet) ble en
PERMANENT blindgate hvis brukeren hadde byttet kortoppsett siden kjøpet ble registrert
(serverens kort-sjekk krevde at kortet fortsatt fantes i brukerens nåværende
`BrukerKort`; med bare ett kort igjen vistes dessuten ingen kontroll til å endre
valget) — rettet med en ny, smalt scopet `ekstraTillattKortId`-unntaksvei i
`validerOgBeregnKjop` (brukt KUN av `redigerKjop`, aldri `lagreKjop`) + at
kort-lista til skjemaet nå er brukerens nåværende kort PLUSS kjøpets eget. Nummer to —
vellykket redigering navigerte IKKE til `/kjop` som spec-ens Boundaries eksplisitt sa
("Always") — viste i stedet en mellomskjerm, rettet til samme `router.push`+`refresh`-
mønster som sletting. Øvrige 8: Lagre/Slett gjort gjensidig utelukkende (racefare),
Prismas P2025 fanget spesifikt for en TOCTOU-glipp (kjøpet slettet fra en annen fane
midt i redigering), `brukerId` lagt i selve skrivekallenes `where` (forsvar-i-dybden),
`Bekreftelsesark` fikk minimal fokushåndtering (inn ved åpning, tilbake til utløseren
ved Avbryt), case-insensitiv butikk-match ved forhåndsutfylling, ubrukt DB-include
fjernet, og to testforbedringer (bevist rekkefølge slett-før-lag i transaksjonen;
dekning for "sats endret" på Trumf-siden, ikke bare kort-siden).

**Utsatt til `deferred-work.md` (2):** manglende feil-logging i catch-blokker
(pre-eksisterende kodebase-bredt mønster siden Story 2.4, ikke en regresjon); ingen
DOM-interaksjonstest-infrastruktur for klientkomponentenes faktiske klikk-/
navigasjonsoppførsel (bekreftet at HELE prosjektet mangler `@testing-library/react`/
jsdom i dag).

**Avvist (2):** dobbel-innsendings-beskyttelse kun per knapp (bekreftet identisk med
eksisterende `RegistrerKjopForm`, ingen ny regresjon); "ubrukt kort-include" (ble
faktisk brukt etter blindgate-fiksen).

**Egen verifisering (etter patch):** `npm run lint`/`tsc --noEmit` 0 feil, `npm test`
173/173 (opp fra 165). Bygget Docker-containeren på nytt med den patchede koden og
kjørte HTTP-nivå-testen på nytt med en ny scenario: bruker A har byttet BORT FRA kortet
som opprinnelig ble brukt på kjøpet (kun Mastercard Premium i `BrukerKort` nå) — hentet
kjøpsdetalj-siden og bekreftet i selve HTML-en at BÅDE kortene vises som valg OG at det
opprinnelig brukte kortet (Amex Elite) er forhåndsvalgt, ikke det nåværende. Ryddet alle
testbrukere/testdata etterpå.

Spec-filens `status: 'done'`, Implementation Notes/Review Triage Log fylt ut.

### Åpne punkter
- Anneli bør selv bekrefte i en ekte nettleser: åpne et kjøp fra Kjøp-fanen, rette et
  felt og se Kjøp-listen/Hjem oppdateres med nye tall, slette et kjøp og se det
  forsvinner, og at Avbryt i slette-bekreftelsen faktisk ikke sletter noe. Sett
  `2-6-rette-og-slette-et-kjøp` til `done` i `sprint-status.yaml` når bekreftet (står nå
  på `review`).
- Story 2.5 (`2-5-se-kjøpslisten`) står fortsatt på `review` fra forrige økt — venter
  fortsatt på Annelis bekreftelse av at "Nylige kjøp" oppdaterer seg live.
- De to utsatte punktene over er ført i `deferred-work.md`.
- Ikke pushet til GitHub ennå (venter på eksplisitt forespørsel).

Speiles i `issues.md`.
