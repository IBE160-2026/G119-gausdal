# README som sensor kan følge

## 2026-12-05 kl. 22:38 — Anneli Gausdal

### Oppgave
Implementere `_bmad-output/implementation-artifacts/spec-5-1-readme-som-sensor-kan-folge.md`
(Story 5.1, første historie i Epic 5): README skal gi en sensor nok til å klone,
starte og teste appen uten å spørre gruppen.

### Plan
Dagens `README.md` hadde allerede oppstart, testbruker, `npm test`/lint og
mappestruktur, men manglet tre ting AC-en krever: en kort beskrivelse av hva appen gjør
og hvem den er for, en setning om at fritekst/KI er valgfritt (NFR-2), og lenker til
planleggings-/prosessdokumentasjonen. Oneshot-rute (dokumentasjon, ingen kode).

### Resultat
**Endret:** `README.md` -- ny "Om appen"-seksjon (hentet fra og justert ned fra
`product-brief.md`s fulle visjon til v1s faktiske omfang -- Trumf+SAS-kort, ingen
fritekst ennå), NFR-2-setning, ny "Dokumentasjon"-seksjon med lenker til `docs/prd.md`,
`epics.md`, satsvedleggene, `.logs/`, og en forhåndslenke til `docs/prosess/README.md`
(kommer i Story 5.5).

**Verifisering utført av meg:** en EKTE, isolert "frisk klone"-test -- stoppet Annelis
kjørende containere (`docker compose down`, volum bevart), startet et helt separat
testmiljø (`docker compose -p g119-fresh-test up -d --build`, ferske volum, samme
porter siden originalen var stoppet), bekreftet i app-loggen at migreringer og seed
kjørte automatisk akkurat som README beskriver, og logget inn med testbrukeren over
ekte HTTP. Rev ned testmiljøet igjen (`-p g119-fresh-test down -v`) og startet Annelis
egne containere på nytt -- bekreftet at hennes testdata (bl.a. Trumf-kroner-tallet fra
forrige økt) fortsatt var der, ingenting gikk tapt. `npm run lint`/`npm test` kjørt på
nytt for god ordens skyld -- 240/240 grønt, 0 lint-feil.

**Landet i 2 commits** på `claude/eager-carson-eldvjj`: e5016fd (README), 1ae1b03 (spec
til `done`, sprint-status). `sprint-status.yaml` har `5-1-readme-...` satt DIREKTE til
`done` -- dokumentasjon, ikke app-UI, ingenting å nettleser-bekrefte i vanlig forstand.

### Åpne punkter
- Ingen nye.
- Ikke pushet til GitHub ennå.

Speiles i `issues.md` (ingen nye punkter denne gangen).
