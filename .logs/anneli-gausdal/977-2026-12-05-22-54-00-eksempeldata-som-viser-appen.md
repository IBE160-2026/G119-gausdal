# Eksempeldata som viser appen

## 2026-12-05 kl. 22:54 — Anneli Gausdal

### Oppgave
Implementere `_bmad-output/implementation-artifacts/spec-5-2-eksempeldata-som-viser-appen.md`
(Story 5.2, andre historie i Epic 5): testbrukeren skal ha begge kort, et poengmål,
startverdier og 10-15 oppdiktede kjøp, slik at en sensor ser appen "i bruk" med en
gang etter innlogging.

### Plan
Ny `seedTestbrukerProfil()` i `prisma/seed.ts`, kalt etter de fire eksisterende
seed-funksjonene: gir testbrukeren begge kort (`BrukerKort`), setter `BrukerProfil`
(poengmål 180 000, startverdier), og registrerer 13 oppdiktede `Kjop`+
`Poengtransaksjon`-par spredt over butikkene, begge kort, én ekte torsdag med
Trippel-Trumf. Poeng regnes med de SAMME domain-funksjonene og `SATS_SEED`-verdiene
appen selv bruker -- bare kjøpene er oppdiktet, ikke tallene. Idempotent (seeder kjøp
bare én gang per database). Oneshot-rute, én blind-hunter-gjennomgang.

### Resultat
**Egen Docker-verifisering (før review):** et HELT ISOLERT testmiljø
(`docker compose -p g119-fresh-test`, egne volum) bekreftet alle 13 kjøp seedet
korrekt, meningsfulle tall på Hjem/Kjøp/Før kjøp. Grep-basert NFR-6-søk i hele repoet
-- ingen ekte nøkler/kortnumre funnet. Rev ned testmiljøet og bekreftet Annelis egne,
ekte containere/data var utberørt.

**1 blind-hunter-gjennomgang, 10 funn, alle selv verifisert:**
- **Patchet (5):** en feilaktig "åtte av ni butikker"-kommentar (koden brukte faktisk
  alle ni) -- rettet + ny test som beviser det faktiske tallet; `console.warn` lagt
  til for manglende kort-/sats-oppslag i stedet for en stille 0; butikk-matching gjort
  case-insensitiv (samme regel som den ekte skrivestien); README oppdatert med at
  testkontoen allerede har meningsfulle data.
- **Utsatt (1):** idempotens-vakten sjekker bare "finnes minst ett kjøp", ikke "finnes
  alle 13" -- en krasjet seed-kjøring midt i løkken ville aldri fullføre resten, logget
  i `deferred-work.md` (lav sannsynlighet, fiksen krever per-rad-dedup).
- **Avvist (2):** en duplisert kort-kode-konstant (ville brutt den bevisste
  database-løse import-isolasjonen testen har); manglende `gyldigTil`-sjekk i
  sats-oppslaget (ikke oppnåelig -- seed lager aldri en historisk sats-rad).

`npm run lint`/`tsc --noEmit` 0 feil, `npm test` 246/246 grønt (opp fra 240). Ny
Docker-kjøring i et tredje, isolert testmiljø bekreftet 0 advarsler og alle 13 kjøp
seedet korrekt på nytt etter patchene.

**Landet i 2 commits** på `claude/eager-carson-eldvjj`: 13e8981 (koden + tester +
README), db87894 (spec til `done`, triage-logg, sprint-status, deferred-work).
`sprint-status.yaml` har `5-2-eksempeldata-...` satt til `done` -- seed-data, ingen
interaktiv UI å nettleser-bekrefte.

### Åpne punkter
- Idempotens-gap-punktet er ført i `deferred-work.md`.
- Ikke pushet til GitHub ennå.
- **Merk:** Annelis egen konto (`petter@eksempel.test`) har fortsatt sine 5 ekte,
  egenregistrerte kjøp -- seed hoppet korrekt over de 13 nye for hennes konto (hun
  hadde allerede kjøp der). De 13 nye vises bare på en HELT FRISK database (f.eks. en
  sensors egen klone, eller hvis hun sletter volumet og starter på nytt selv).

Speiles i `issues.md` (ingen nye punkter denne gangen).
