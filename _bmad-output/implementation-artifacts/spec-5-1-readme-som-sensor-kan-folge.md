---
title: 'README som sensor kan følge uten hjelp'
type: 'feature'
created: '2026-12-05'
status: 'done'
route: 'oneshot'
review_loop_iteration: 0
context: []
---

<frozen-after-approval reason="human-owned intent — do not modify unless human renegotiates">

## Intent

**Problem:** Dagens `README.md` har allerede oppstart, testbruker, `npm test`/lint og
mappestruktur -- men mangler tre ting AC-en krever: (1) en kort beskrivelse av HVA appen
gjør og HVEM den er for, (2) en setning om at fritekst er valgfritt og krever ingen
KI-nøkkel (NFR-2), (3) lenker til planleggings-/prosessdokumentasjonen.

**Approach:** Utvid `README.md` med en kort "Om appen"-seksjon øverst (hentet fra
`product-brief.md`s "Hvem dette er for", men justert til v1s FAKTISKE omfang --
Trumf+SAS-kort, ingen fritekst/flere kilder ennå, det er Epic 6), en linje om NFR-2 i
oppstartsdelen, og en ny "Dokumentasjon"-seksjon med lenker til `docs/prd.md`,
`_bmad-output/planning-artifacts/epics.md`, og `.logs/` (sesjonslogger) -- `docs/
prosess/README.md` lenkes også, med en fotnote om at den kommer i Story 5.5 hvis den
ikke finnes ennå når denne historien lander.

**Verifisering:** en ISOLERT "frisk klone"-test (egen docker-compose-prosjektnavn, egne
volum) som IKKE rører Annelis eksisterende testdata/-container, for å bekrefte at
`docker compose up` fra et helt tomt utgangspunkt faktisk virker som README beskriver.

**Aldri:** ikke love funksjonalitet som ikke er bygget ennå (fritekst/KI, Epic 6;
flere poengkilder enn Trumf+kort; publisert URL, Story 5.6).

</frozen-after-approval>

## Implementation Notes

Implementert direkte (dokumentasjon, ingen kode).

**Endret:** `README.md` -- ny "Om appen"-seksjon (hva/hvem, hentet fra og justert ned
fra `product-brief.md`s fulle visjon til v1s faktiske omfang), en NFR-2-setning i
oppstartsdelen, og en ny "Dokumentasjon"-seksjon med lenker til `docs/prd.md`,
`epics.md`, `vedlegg-satser.md`/`verifiseringsliste.md`, `.logs/`, og en forhåndslenke
til `docs/prosess/README.md` (kommer i Story 5.5).

**Verifisering utført av meg:** kjørte en EKTE "frisk klone"-test -- stoppet Annelis
kjørende containere (`docker compose down`, volum bevart), startet et HELT ISOLERT
testmiljø (`docker compose -p g119-fresh-test up -d --build`, egne, ferske volum,
samme porter siden de opprinnelige var stoppet), bekreftet i app-loggen at migreringer
og seed kjørte automatisk akkurat som README beskriver, og logget inn med testbrukeren
over ekte HTTP. Rev ned testmiljøet igjen (`docker compose -p g119-fresh-test down -v`)
og startet Annelis egne containere på nytt (`docker compose up -d`) -- bekreftet at
hennes testdata (bl.a. Trumf-kroner-tallet fra en tidligere økt) fortsatt var der
etterpå, ingenting gikk tapt.

`npm run lint`/`npm test` kjørt på nytt for god ordens skyld (ingen kodeendring i denne
historien) -- 240/240 grønt, 0 lint-feil.