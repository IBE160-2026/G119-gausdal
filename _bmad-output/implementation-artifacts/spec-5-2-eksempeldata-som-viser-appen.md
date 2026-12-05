---
title: 'Eksempeldata som viser appen'
type: 'feature'
created: '2026-12-05'
status: 'in-progress'
route: 'oneshot'
review_loop_iteration: 0
context: []
---

<frozen-after-approval reason="human-owned intent — do not modify unless human renegotiates">

## Intent

**Problem:** `prisma/seed.ts` oppretter i dag bare den tomme testbrukeren + kataloger
(kort/sats/butikk) -- ingen `BrukerKort`, `BrukerProfil` eller `Kjop`. Logger sensor inn,
møtes hen av oppsett-flyten og tomme lister, ikke en app "i bruk".

**Approach:** Ny `seedTestbrukerProfil()` i `prisma/seed.ts`, kjørt etter de fire
eksisterende seed-funksjonene:
- Gir testbrukeren BEGGE kort (`BrukerKort`, idempotent `upsert` per rad).
- Setter `BrukerProfil` (poengmål 180 000, `trumfKoblet: true`, begge Companion
  Ticket/Fly Premium-flaggene sanne siden brukeren har begge kort, rimelige
  startverdier) -- `upsert`, idempotent.
- Registrerer 13 oppdiktede `Kjop` + `Poengtransaksjon`-par (innenfor AC-ens 10-15),
  spredt over åtte av de ni Trumf-butikkene (ikke alle ni -- realistisk variasjon er
  viktigere enn fullstendighet) PLUSS én butikk utenfor de ni ("Vinmonopolet", for å
  vise 0-Trumf-poeng-grenen i en ekte rad), begge kort, én ekte torsdag (2026-11-05)
  med Trippel-Trumf. Poeng regnes med DE SAMME domain-funksjonene
  (`beregnKortpoeng`/`beregnTrumfBonusOre`/`beregnTrumfPoeng`) og de samme
  `SATS_SEED`-verdiene som appen selv bruker -- ingen hardkodede, "oppdiktede" poeng-
  tall, bare oppdiktede KJØP. Idempotent: hopper over hele kjøps-seedingen hvis
  brukeren allerede har minst ett `Kjop` (kjører bare én gang per database, ikke på
  hver `docker compose up`).

**Verifisering:** egen Docker-kjøring (fersk database) + et grep-basert søk i hele
repoet (inkl. git-historikk) etter ekte API-nøkler/kortnummer/kvitteringer (NFR-6).

**Aldri:** ingen ekte personopplysninger, kortnumre eller kvitteringsbilder -- bare
oppdiktede butikknavn/beløp/datoer. Ingen endring i selve regelmotoren eller
Kjop-skrivingen appen selv bruker (Story 2.4/2.6) -- seed-skriptet skriver direkte med
Prisma, akkurat som det allerede gjør for testbrukeren selv.

</frozen-after-approval>

## Implementation Notes

