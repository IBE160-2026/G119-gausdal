---
title: 'Ryddig repo'
type: 'feature'
created: '2026-12-05'
status: 'done'
route: 'oneshot'
review_loop_iteration: 0
context: []
---

<frozen-after-approval reason="human-owned intent — do not modify unless human renegotiates">

## Intent

**Problem:** `product-brief.md` og `tilbakemelding-product-brief.md` lå løst i
rotmappen (AC-en navngir dem eksplisitt). Et separat funn under arbeidet: en helt
urelatert fil, `.docs/planning-artifacts/architecture/technology.md`, beskrev et annet
prosjekt (en Pytagoras Forlag-nettside) -- åpenbart et referanseeksempel lagt inn
tidlig og glemt, ikke del av G119-gausdals dokumentasjon.

**Approach:**
- `git mv` de to navngitte filene til `docs/`, og rett opp de to interne lenkene som
  pekte relativt til deres GAMLE rotplassering (`product-brief.md` selv, og
  `docs/prd.md`s egen lenke tilbake).
- Fjernet `.docs/`-mappen (hele, urelatert til dette prosjektet) -- bekreftet med
  Anneli først siden filen var bevisst lagt til av henne på et tidspunkt, ikke noe en
  AI skal fjerne uten å spørre.
- La til en lenke til `docs/product-brief.md` i READMEs "Dokumentasjon"-seksjon
  (Story 5.1).
- Bekreftet `.gitignore` allerede utelukker `node_modules/`/`.next/`/`.env`/
  `*.tsbuildinfo` (ingen av dem er spor i git, bekreftet med `git ls-files`), og at
  ingen `.env`-fil eller ekte hemmelighet noensinne har vært committet i HELE
  git-historikken (`git log --all -p`-søk).

**Aldri:** ikke flyttet/endret noe annet i rotmappen -- resten (config, README,
dokumentmapper) var allerede riktig plassert.

</frozen-after-approval>

## Implementation Notes

Implementert direkte (fil-flytting + lenkefiks, ingen kode).

**Endret:** `docs/product-brief.md`/`docs/tilbakemelding-product-brief.md` (flyttet
fra rot, historikk bevart med `git mv`), `docs/product-brief.md`s to interne lenker
(pekte til `docs/vedlegg-satser.md`/`docs/prd.md`, nå `vedlegg-satser.md`/`prd.md`
siden filen selv nå ligger i `docs/`), `docs/prd.md`s lenke tilbake (`../product-brief.md`
-> `product-brief.md`), `README.md` (ny lenke til `docs/product-brief.md`). Fjernet
`.docs/`-mappen (urelatert annet-prosjekt-fil, bekreftet med Anneli først).

**Verifisering utført av meg:**
- `git ls-files | grep -E "tsbuildinfo|\.next/|node_modules/|^\.env$"` -- ingen treff,
  `.gitignore` håndhever allerede dette korrekt.
- `git log --all --diff-filter=A --name-only` for `.env`-filer -- ingen treff utenom
  `.env.example`/`.env.*.example`.
- `git log --all -p` grep etter nøkkel-/hemmelighet-mønstre -- eneste treff er
  eksplisitt navngitte, dokumenterte PLASSHOLDERE i `Dockerfile`
  (`byggetid-placeholder-ikke-en-ekte-hemmelighet`, `unused:unused@localhost`), ikke
  ekte hemmeligheter.
- `npm run lint`/`tsc --noEmit` 0 feil, `npm test` 246/246 (ingen kode rørt, kjørt for
  god ordens skyld).
- Kjørte `npm run build` lokalt (uten `.env`) for å bekrefte at en vanlig build ikke
  etterlater noe git ville sporet -- builden feilet som FORVENTET (ingen
  `DATABASE_URL` satt utenfor Docker, samme krav README allerede dokumenterer), men
  `git status` viste ingen nye spor av `.next/` eller liknende -- `.gitignore`
  fungerer uendret. Selve Docker-builden (den faktisk støttede veien) er allerede
  verifisert gjentatte ganger tidligere i denne sesjonen.