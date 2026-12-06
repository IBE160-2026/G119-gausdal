---
title: 'Prosessdokumentasjon som kan følges'
type: 'feature'
created: '2026-12-06'
status: 'done'
route: 'oneshot'
review_loop_iteration: 0
context: []
---

<frozen-after-approval reason="human-owned intent — do not modify unless human renegotiates">

## Intent

**Problem:** Prosessen fra idé til kode er reell og godt dokumentert, men spredt --
planleggingsdokumentene ligger i `_bmad-output/planning-artifacts/` (hver med sin egen
dato-mappe), sesjonsloggene i `.logs/`, og FR-til-kode-sporbarheten bare implisitt i
commit-meldinger. Ingen samlet side en sensor kan starte fra.

**Approach:** Ny `docs/prosess/README.md`:
- Lenker til alle planleggingsdokumentene i rekkefølgen de faktisk ble laget (lest ut
  av de tidligste sesjonsloggene, 999/998/997-filene, som har eksakte datoer/klokkeslett
  og commit-hasher for hvert steg -- ikke gjettet).
- En tabell over fire sentrale arkitekturvalg (PostgreSQL, ren kjerne i `domain/`,
  Better Auth, satser som data) med BÅDE begrunnelse og det konkrete alternativet som
  ble vurdert og forkastet -- hentet fra `ARCHITECTURE-SPINE.md` og dens egen
  beslutningslogg i sesjonsloggen.
- En FR -> historie -> commit-tabell for "kjernen" (Epic 1-4, slik
  `ARCHITECTURE-SPINE.md` selv definerer det) -- hver commit-hash verifisert å faktisk
  eksistere i git-historikken før publisering i dokumentet. FR-er fra Epic 6/7 (ikke
  bygget i v1) er eksplisitt merket som det, ikke oppfunnet.

**Aldri:** ikke oppfunnet commit-hasher eller datoer -- alt hentet fra ekte
sesjonslogger/`git log` og verifisert. Ikke dupliserte planleggingsdokumentenes
innhold -- bare lenket til dem.

</frozen-after-approval>

## Implementation Notes

Implementert direkte (dokumentasjon), ingen kode.

**Nye filer:** `docs/prosess/README.md`. **Endret:** `README.md` (den tidligere
forhåndslenken til `docs/prosess/README.md` fra Story 5.1 er nå en ekte lenke, pluss
en ny lenke til `docs/testplan.md`).

**Verifisering utført av meg:**
- Leste de tre tidligste sesjonsloggfilene (`999-2026-11-11-...-prd-og-design.md`,
  `998-...-arkitektur.md`, `997-...-epics-og-historier.md`) for å få EKSAKT
  kronologi/klokkeslett/commit-hasher for hvert planleggingssteg, i stedet for å gjette
  rekkefølgen fra mappe-datoer alene (UX- og arkitektur-mappene deler samme dato,
  2026-11-24 -- bare sesjonsloggens klokkeslett avgjør den faktiske rekkefølgen).
- Leste `ARCHITECTURE-SPINE.md` fullt ut for de 12 AD-ene, og krysjekket
  "alternativ vurdert"-kolonnen mot sesjonsloggens egen begrunnelsestekst (f.eks.
  "Auth.js er byttet ut siden v5 fortsatt er beta").
- Bygget FR -> historie -> commit-tabellen fra `epics.md`s egen FR-til-epic-liste og
  `git log --oneline --all | grep "Story X.Y:"`, og verifiserte ALLE 19 refererte
  commit-hasher faktisk eksisterer med `git log --format="%H" -1 <hash>` før
  publisering.
- `npm run lint`/`tsc --noEmit`/`npm test` kjørt for god ordens skyld (ingen kode
  rørt) -- 246/246, 0 feil.