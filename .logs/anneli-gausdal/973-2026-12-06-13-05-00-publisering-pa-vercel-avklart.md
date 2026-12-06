# Publisering på Vercel — avklart som ikke et reelt krav

## 2026-12-06 kl. 13:05 — Anneli Gausdal

### Oppgave
Fortsette til Story 5.6 (Publisering på Vercel). Startet med å spørre Anneli hvordan
hun ville gjøre selve publiseringen (siden jeg ikke kan opprette Vercel-/database-
kontoer for henne) — hun avklarte i stedet at faktisk publisering IKKE er et reelt
krav fra kurset/sensor. Det faktiske kravet er at appen kan kjøres LOKALT, med
README.md som beskriver hvordan og hvilke API-nøkler som trengs.

### Plan
Ingen faktisk Vercel-/database-kontooppretting. I stedet: bekreftet at `README.md`
(bygget i Story 5.1) allerede dekker det reelle kravet, og gjort API-nøkkel-svaret
enda mer eksplisitt (egen underseksjon i stedet for innbakt i en lengre setning).
Skrev en spec (`spec-5-6-publisering-pa-vercel.md`) som dokumenterer avklaringen, satt
`5-6`/`epic-5` til `done` på det grunnlaget. Lagret avklaringen som en varig
prosjekt-hukommelse (`no-vercel-deployment-required.md`) slik at fremtidige økter
ikke prøver å publisere til Vercel bare fordi `epics.md` nevner det.

### Resultat
`README.md`: ny, tydelig "API-nøkler"-underseksjon under Forutsetninger: "Ingen
API-nøkler er nødvendige for å kjøre appen", med forklaring (ingen KI-funksjonalitet
bygget i v1). Bekreftet resten av README allerede dekker oppstart fullstendig.

`npm run lint`/`tsc --noEmit`/`npm test` kjørt for god ordens skyld (ingen kode rørt)
-- 246/246, 0 feil.

**Landet i 2 commits** på `claude/eager-carson-eldvjj`: 7d11711 (README-seksjonen),
db89152 (spec + sprint-status). `sprint-status.yaml` har `5-6-publisering-på-vercel`
OG `epic-5` satt til `done` -- ikke fordi appen er publisert, men fordi det REELLE
kravet (lokal kjøring + README) er oppfylt, bekreftet direkte av Anneli.
`epics.md`/`ARCHITECTURE-SPINE.md` er IKKE endret (historiske planleggingsdokumenter
beholdes som de var skrevet) -- spec-filen er rettelsen som gjelder for leveransen.

Med dette er **hele Epic 5 ferdig**, og dermed Epic 1-5 (kjernen + "klar for sensor").

### Åpne punkter
- Ingen nye fra denne avklaringen.
- Ikke pushet til GitHub ennå.
- Tidligere åpne punkter (nettleser-bekreftelser for Story 2.5/2.6/3.2/4.2) står
  fortsatt åpne, se `issues.md`.

Speiles i `issues.md` (ingen nye punkter denne gangen).
