---
title: 'Publisering på Vercel'
type: 'feature'
created: '2026-12-06'
status: 'done'
route: 'oneshot'
review_loop_iteration: 0
context: []
---

<frozen-after-approval reason="human-owned intent — do not modify unless human renegotiates">

## Intent

**Problem:** `epics.md`s Story 5.6 beskriver faktisk publisering på Vercel med en
administrert PostgreSQL-database. Anneli klargjorde eksplisitt (2026-12-06): dette er
IKKE et reelt krav fra kurset/sensor -- det faktiske kravet er at appen kan kjøres
LOKALT, med README.md som beskriver hvordan og hvilke API-nøkler som trengs. Dette
overstyrer epics.md-teksten (et planleggingsdokument skrevet før denne avklaringen,
ikke endret i etterkant for å bevare historien -- se Boundaries).

**Approach:** Ingen faktisk Vercel-/database-kontooppretting gjøres (krever Annelis
egne kontoer uansett, noe jeg ikke kan opprette autonomt). I stedet: bekreftet at
`README.md` allerede dekker det REELLE kravet (oppstart + API-nøkler, bygget i Story
5.1), og gjort API-nøkkel-svaret enda mer eksplisitt og ikke-tvetydig ("Ingen
API-nøkler er nødvendige") i en egen underseksjon, i stedet for innbakt i en lengre
setning.

**Aldri:** ikke endret `epics.md`/`ARCHITECTURE-SPINE.md` -- de er historiske
planleggingsdokumenter som beskriver hva som var planlagt DA de ble skrevet, ikke noe
som skal rettes retroaktivt når kravet avklares senere. Denne spec-filen ER rettelsen
som gjelder for v1-leveransen.

</frozen-after-approval>

## Implementation Notes

Implementert direkte (dokumentasjon), ingen kode, ingen faktisk publisering.

**Endret:** `README.md` -- API-nøkkel-svaret flyttet til en egen, tydelig
"API-nøkler"-underseksjon under "Forutsetninger": "Ingen API-nøkler er nødvendige for
å kjøre appen", med forklaring av hvorfor (ingen KI-funksjonalitet bygget i v1).

**Verifisering utført av meg:** leste README.md i sin helhet på nytt -- bekreftet at
"hvordan man kjører applikasjonen" allerede er dekket fullstendig (Forutsetninger,
Kjøre appen, Testbruker, Kjøre tester) fra Story 5.1, og at det nå ikke er TVIL om
API-nøkkel-svaret. `npm run lint`/`tsc --noEmit`/`npm test` kjørt for god ordens skyld
(ingen kode rørt) -- 246/246, 0 feil.

Sprint-status for `5-6-publisering-på-vercel` satt til `done` -- IKKE fordi appen er
publisert (den er ikke det), men fordi den REELLE historien (README beskriver
oppstart og API-nøkkel-behov for lokal kjøring) er oppfylt, bekreftet direkte av
Anneli som den faktiske sensor-forventningen.