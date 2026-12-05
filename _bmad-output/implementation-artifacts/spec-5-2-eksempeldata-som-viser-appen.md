---
title: 'Eksempeldata som viser appen'
type: 'feature'
created: '2026-12-05'
status: 'done'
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

Implementert direkte (liten endring, ingen dispatch), én blind-hunter-gjennomgang.

**Endret:** `prisma/seed.ts` (ny `seedTestbrukerProfil()` + `TESTKJOP_SEED`, kalt fra
hovedkjeden), `tests/prisma-seed-data.test.ts` (nye tester for seed-dataens form),
`README.md` (testbruker-seksjonen nevner nå at kontoen allerede har kort/profil/13 kjøp).

**Verifisering utført av meg (før review):** regnet gjennom poeng for et par rader for
hånd. `npm run lint`/`tsc --noEmit` 0 feil, `npm test` 245/245. Egen Docker-
verifisering i et HELT ISOLERT testmiljø (`docker compose -p g119-fresh-test`, egne
volum, rørte ikke Annelis kjørende containere/data): bekreftet i app-loggen at alle 13
kjøp ble seedet, logget inn og bekreftet meningsfulle tall på Hjem ("1 259 poeng (192,95
Trumf-kroner) venter..."), Kjøp (13 rader med kort/Trumf-fordeling) og Før kjøp. Kjørte
et grep-basert NFR-6-søk i hele repoet (API-nøkkel-mønstre, 13-19-sifrede
tall-sekvenser, kvitterings-/receipt-filnavn) -- ingen ekte funn, bare
migrasjonstidsstempler og en commit-hash som falske positiver. Rev ned testmiljøet og
startet Annelis egne containere på nytt -- bekreftet at seed KORREKT hoppet over
kjøps-seedingen for hennes konto (hun hadde allerede 5 ekte, egne testkjøp fra tidligere
i sesjonen) og at disse fortsatt var intakte etterpå.

**Etter review-runden:** 5 funn rettet (en feilaktig "åtte av ni butikker"-kommentar
som egentlig alltid brukte alle ni -- rettet kommentar + ny test som beviser det
faktiske tallet; `console.warn` lagt til for manglende kort-/sats-oppslag i stedet for
en stille 0; butikk-matching gjort case-insensitiv, samme regel som den ekte
skrivestien; README oppdatert med hva testbrukeren allerede har), 1 utsatt
(idempotens-vakten sjekker bare "finnes minst ett kjøp", ikke "finnes alle 13" --
logget i `deferred-work.md`), 2 avvist. `npm run lint`/`tsc --noEmit` 0 feil, `npm
test` 246/246 grønt. Ny Docker-kjøring i et tredje, helt isolert testmiljø bekreftet
0 advarsler fra de nye `console.warn`-linjene (ingen oppslag faktisk mangler i
praksis) og alle 13 kjøp seedet korrekt på nytt.

## Review Triage Log

1 blind-hunter-gjennomgang (oneshot-ruten), 10 funn.

1. Kodekommentaren sa "åtte av ni butikker", men koden brukte faktisk alle ni.
   Verdikt: low, trivielt men reelt. Rute: patch -- rettet kommentaren, lagt
   til en test som beviser det faktiske tallet.
2. `KORT_KODE_TIL_SATS_KILDE_SEED` dupliserer `sats.ts`s eksporterte konstant.
   Verdikt: ikke verdt å fikse -- å importere fra `sats.ts` ville trigget
   `db.ts`/`config.ts`s miljøvariabel-validering ved import, og ødelagt
   `tests/prisma-seed-data.test.ts`s bevisste database-løse import av seed-
   konstanter (samme `hentDb()`-lazy-mønster filen allerede dokumenterer). Matcher
   også et allerede akseptert mønster (kort-kode-mapping duplisert fire steder,
   Story 1.7s deferred-work.md). Avvist.
3. Sats-oppslaget sjekker ikke `gyldigTil === null` som `hentAktivSats` gjør.
   Verdikt: ikke oppnåelig -- `seedSatser()` lager aldri en andre, historisk rad
   for samme (kilde, poengtype); det finnes alltid høyst én. Avvist.
4. Manglende kort-/sats-oppslag feiler stille (0 poeng) uten varsel. Verdikt: low,
   reelt. Rute: patch -- lagt til `console.warn`.
5. Idempotens-vakten sjekker bare "finnes minst ett kjøp", ikke "finnes alle 13" --
   en krasjet seed-kjøring midt i løkken ville aldri fullføre resten. Verdikt:
   reelt, men lav sannsynlighet og fiksen krever per-rad-dedup. Rute: defer --
   logget i `deferred-work.md`.
6. Ingen test beviser at butikkene INNENFOR de ni faktisk matcher `BUTIKK_SEED`
   eksakt. Verdikt: low, reelt (nettopp hvordan funn 1 gikk udekket). Rute:
   patch -- ny test.
7. Butikk-matching i seed er case-sensitiv, ulikt den ekte skrivestiens
   case-insensitive regel. Verdikt: low, reelt (ikke en aktiv bug i dag, men en
   divergens fra det seed-dataen skal speile). Rute: patch -- gjort
   case-insensitiv.
8. README nevner ikke at testkontoen nå har kort/profil/kjøp forhåndssatt opp.
   Verdikt: medium, reelt -- direkte relevant for Story 5.1s "sensor skal vite
   hva å forvente". Rute: patch -- lagt til en setning.
9. Spec-ens Implementation Notes var tom på tidspunktet funnet ble rapportert.
   Verdikt: prosess, ikke kode -- fylt ut som normal del av ferdigstillingen.
10. Samme rotårsak som funn 6 -- ingen test fanget "8/9"-avviket. Dekket av patch 6.