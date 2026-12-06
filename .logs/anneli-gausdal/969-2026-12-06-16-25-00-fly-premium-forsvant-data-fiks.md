# Fly Premium forsvant fra Hjem — dataårsak, ikke kodefeil

## 2026-12-06 kl. 16:25 — Anneli Gausdal

### Oppgave
Anneli rapporterte: "Under hjem forsvant oversikten over opptjeningen til de
forskjellige nivåene av FlyPremium." Hun bekreftet samtidig at mekanismen er riktig
forstått: kortkjøp med Mastercard bidrar til opptjening mot Fly Premium, og Fly
Premium deles i fire nivåer (0/75 000/125 000/200 000 bonuspoeng), som skal vises på
Hjem.

### Plan
Undersøkte først om dette var en kodefeil. Fant i stedet, ved å lese
`.logs/anneli-gausdal/990-2026-12-02-10-22-00-meg-endre-oppsett-og-saldoer.md`, at en
tidligere økt (2026-12-02) bevisst satte `harFlyPremium: false` direkte i databasen
for å teste "Fly Premium ikke valgt"-scenarioet på Meg-siden, og aldri reverterte
det etterpå — bare annen testdata ble ryddet opp. Siden samme Postgres-volum har
vært i bruk siden, har flagget stått på `false` i den delte kontoen helt til nå.
Koden selv (`visFlyPremium = harFlyPremium && harMastercardPremium` i
`(app)/page.tsx`) er riktig — Mastercard Premium-kortet fantes fortsatt, bare selve
målflagget var av.

Spurte Anneli om hun ville ha det satt tilbake direkte (med et oppgitt poengtall)
eller gjøre det selv via `/oppsett/mal`. Hun valgte "sett det tilbake direkte", men
ga aldri et konkret tall for `bonuspoengSiste12Mnd` (startverdien) -- bekreftet i
stedet bare at mekanismen (en startverdi satt ved oppsett, akkurat som Companion
Tickets Amex-forbruk) allerede er riktig designet.

### Resultat
Satte `harFlyPremium = true` og `bonuspoengSiste12Mnd = 0` direkte i databasen for
`petter@eksempel.test` (ingen opprinnelig verdi å gjenopprette -- den var tapt, ikke
bare skjult). Bekreftet med ekte HTTP-kall at Hjem igjen viser Fly Premium-kortet
("Nivå 1. 74 919 poeng igjen til 75 000." + progresjonsbar, inkl. de 81 poengene fra
registrerte Mastercard-kjøp lagt til startverdien) og at Meg-siden forhåndsutfyller
feltet med `0`, redigerbart via "Oppdater saldoer".

Ingen kodeendring -- ren dataretting. Ingen nye commits.

### Åpne punkter
- Anneli bør selv sette riktig `bonuspoengSiste12Mnd`-startverdi via Meg →
  "Oppdater saldoer" (feltet står nå på `0`, en plassholder, ikke det faktiske
  poengtallet hennes).
- Vurder om fremtidige "sett X: false for å teste et scenario direkte i databasen"-
  steg i en sesjonslogg bør markeres tydeligere som MÅ reverteres før økten avsluttes
  (denne gangen stod det i Resultat-teksten, men ble ikke fanget opp som et eget,
  sjekkbart åpent punkt i `issues.md`).

Speiles i `issues.md`.
