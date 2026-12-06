# Feil i KI-generert kode: funnet og rettet

Prosessen for hver historie (se [`README.md`](README.md)) inkluderer alltid en
kodegjennomgang (1-3 parallelle, blinde gjennomganger) FØR koden committes —
feilene under ble derfor funnet og rettet mens koden fortsatt var ukommittert.
Den committede koden er allerede den rettede versjonen; beviset er spec-filens egen
**Review Triage Log**-seksjon (ikke en separat "fix"-commit), som denne siden lenker
til for hvert eksempel.

Dette er fire av et stort antall funn gjennom prosjektet (se de enkelte spec-filenes
Review Triage Log for alle) — valgt fordi de er konkrete, har en klar
"brukeren ville opplevd X"-konsekvens, og er lette å verifisere mot koden slik den
er i dag.

## 1. "Nylige kjøp" oppdaterte seg aldri live (Story 2.5)

**Hva brukeren ba om:** Anneli ba eksplisitt om å se kjøpshistorikken rett etter å ha
registrert et kjøp, uten å navigere bort.

**Feilen:** `registrer-kjop-form.tsx`s suksess-sti etter lagring kalte bare
`setPoengfordeling(...)` — `router.refresh()` (som henter Server Component-innholdet,
inkl. "Nylige kjøp", på nytt) lå bare inni "Ferdig"-knappens `onClick`, som i tillegg
navigerer bort. Nettoeffekten: nøyaktig den funksjonen Anneli ba om virket ikke i det
ene øyeblikket den er ment for.

**Hvordan funnet:** verification-gap-reviewer, ved å lese koden og spørre "hva beviser
faktisk at dette oppdaterer seg LIVE, ikke bare etter navigasjon?". Bekreftet av meg
ved å lese koden på nytt, så verifisert i en ekte Docker-container (registrerte et
kjøp, hentet siden på nytt umiddelbart — kjøpet var der etter rettingen, ikke før).

**Rettet:** lagt til `router.refresh()` rett etter `setPoengfordeling(...)`, uavhengig
av knappen.

**Bevis:** [`spec-2-5-se-kjopslisten.md`](../../_bmad-output/implementation-artifacts/spec-2-5-se-kjopslisten.md)s
Review Triage Log, punkt 1. Landet i commit `5271f15`.

## 2. Et kjøp ble umulig å redigere hvis kortoppsettet var endret (Story 2.6)

**Scenario:** bruker registrerer et kjøp med Amex Elite, går senere til `/oppsett` og
velger bare Mastercard Premium (en reell, støttet flyt). Går tilbake til det gamle
kjøpet for å rette et feilskrevet beløp — lagring feilet med "Ugyldig kort.", og med
bare ett kort igjen vistes ingen kontroll til å endre valget. Kjøpet kunne aldri rettes
igjen (bare slettes).

**Feilen:** `redigerKjop()` gjenbrukte `lagreKjop()`s "kortet må finnes i brukerens
NÅVÆRENDE `BrukerKort`"-regel uendret — riktig for NY registrering, men feil for
REDIGERING av et gammelt kjøp som brukte et kort som siden er fjernet.

**Hvordan funnet:** blind-hunter OG edge-case-hunter, uavhengig av hverandre, i samme
gjennomgangsrunde.

**Rettet:** ny `ekstraTillattKortId`-unntaksvei i den delte valideringsfunksjonen
(kun brukt av `redigerKjop`, aldri av `lagreKjop`) som tillater kjøpets opprinnelige
kort selv om det ikke lenger er i `BrukerKort` — pluss at redigeringssidens kort-liste
nå alltid inkluderer kjøpets eget kort.

**Bevis:** [`spec-2-6-rette-og-slette-et-kjop.md`](../../_bmad-output/implementation-artifacts/spec-2-6-rette-og-slette-et-kjop.md)s
Review Triage Log, punkt 1. Landet i commit `411d076`.

## 3. "Trumf: 0 poeng" uten forklaring når Trumf ikke var koblet (Story 4.2)

**Feilen:** "Før kjøp"-anbefalingen viste "0 poeng" for Trumf-delen når brukeren ikke
hadde koblet Trumf til EuroBonus, men KUN forklaringsteksten for "butikken er utenfor
de ni" fantes — som ikke vises når butikken faktisk ER en av de ni. Brukeren satt
igjen med et uforklart null, uten å forstå hvorfor eller hvordan det kunne fikses.

**Hvordan funnet:** alle tre gjennomgangene (blind-hunter, edge-case-hunter,
verification-gap) fant akkurat dette, uavhengig av hverandre — et sterkt signal om at
det var et reelt, lett-å-se hull. Jeg krysjekket også mot epics.mds egen AC for Story
4.1, som eksplisitt krever at "årsaken følger med" når Trumf-poeng er 0.

**Rettet:** nytt `trumfForklaring`-felt (streng eller `null`) i den rene
sammenstillingsfunksjonen, som velger riktig forklaring blant to gjensidig
utelukkende årsaker (butikk utenfor de ni ELLER ikke koblet) — i stedet for å utlede
teksten fra et enkelt boolsk flagg i komponenten.

**Bevis:** [`spec-4-2-for-kjop-skjermen.md`](../../_bmad-output/implementation-artifacts/spec-4-2-for-kjop-skjermen.md)s
Review Triage Log, punkt 1. Landet i commit `e9c7132`.

## 4. "ca. 0 poeng" ga en falsk antydning om usikkerhet (Story 2.4)

**Feilen:** `Poengfordeling`s Trumf-rad viste "ca. 0 poeng" så snart butikken var
Trumf-støttet, uansett faktisk poengsum — selv et kjøp som regnet seg ned til EKSAKT
0 poeng fikk et "ca." foran, som antyder en usikkerhet som ikke finnes (0 er 0, ikke
en estimert størrelse).

**Hvordan funnet:** en av de tre kodegjennomgangene i Story 2.4-runden (18 funn totalt
denne historien), ved å lese komponentens betingelse isolert fra hvordan den faktisk
ble kalt.

**Rettet:** betingelsen endret til `trumfStottet && trumfPoeng > 0` (begge må være
sanne), i stedet for bare `trumfStottet`.

**Bevis:** [`spec-2-4-registrere-kjop-med-skjema-og-se-poengfordelingen.md`](../../_bmad-output/implementation-artifacts/spec-2-4-registrere-kjop-med-skjema-og-se-poengfordelingen.md)s
Review Triage Log. Landet i commit `73400cb`.
