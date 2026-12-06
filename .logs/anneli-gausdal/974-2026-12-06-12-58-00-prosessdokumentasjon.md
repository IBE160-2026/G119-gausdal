# Prosessdokumentasjon som kan følges

## 2026-12-06 kl. 12:58 — Anneli Gausdal

### Oppgave
Implementere `_bmad-output/implementation-artifacts/spec-5-5-prosessdokumentasjon.md`
(Story 5.5, femte historie i Epic 5): en samlet `docs/prosess/README.md` som lenker
til all planleggingsdokumentasjon i rekkefølgen den ble laget, forklarer
arkitekturvalgene med begrunnelse og alternativer, og har en FR-til-historie-til-
commit-tabell for kjernen.

### Plan
Leste de tre tidligste sesjonsloggene (999-prd-og-design, 998-arkitektur,
997-epics-og-historier) for eksakt kronologi/klokkeslett/commit-hasher — UX- og
arkitektur-mappene deler samme dato (2026-11-24), bare loggens klokkeslett (11:55 vs.
12:42) avgjør faktisk rekkefølge. Leste `ARCHITECTURE-SPINE.md` fullt ut for de 12
AD-ene. Bygget FR-tabellen fra `epics.md`s FR-til-epic-liste og `git log`.

### Resultat
Ny `docs/prosess/README.md`: syv lenker i kronologisk rekkefølge (brief -> PRD -> UX
-> arkitektur -> epics -> spec-filer -> sesjonslogger), en tabell over fire sentrale
arkitekturvalg (PostgreSQL vs. SQLite, ren kjerne i `domain/` vs. logikk i Server
Actions, Better Auth vs. Auth.js v5-beta, satser som data vs. hardkodet) med
begrunnelse OG det konkrete alternativet forkastet for hver, og en FR -> historie ->
commit-tabell for Epic 1-4 (kjernen) — FR-er fra Epic 6/7 (ikke bygget) eksplisitt
merket som det, ikke oppfunnet.

**Verifisert alle 19 refererte commit-hasher** faktisk eksisterer med
`git log --format="%H" -1 <hash>` før publisering — ingen gjettede referanser.
Oppdaterte README.md: den tidligere forhåndslenken til `docs/prosess/README.md` fra
Story 5.1 er nå en ekte lenke, pluss en ny lenke til `docs/testplan.md`.

`npm run lint`/`tsc --noEmit`/`npm test` kjørt for god ordens skyld (ingen kode rørt)
-- 246/246, 0 feil.

**Landet i 2 commits** på `claude/eager-carson-eldvjj`: b5ae0ab (prosess-dokumentet +
README-lenker), e079851 (spec til `done`, sprint-status). `sprint-status.yaml` har
`5-5-prosessdokumentasjon-...` satt til `done`.

### Åpne punkter
- Ingen nye.
- Ikke pushet til GitHub ennå.
- Gjenstår i Epic 5: Story 5.6 (Publisering på Vercel) — krever Annelis egne
  Vercel-/administrert-Postgres-kontoer, kan ikke gjøres helt autonomt.

Speiles i `issues.md` (ingen nye punkter denne gangen).
