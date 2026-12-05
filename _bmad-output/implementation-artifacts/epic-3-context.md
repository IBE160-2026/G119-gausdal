# Epic 3 Context: Se fremgang mot poengmålet

<!-- Compiled from planning artifacts. Edit freely. Regenerate with compile-epic-context if planning docs change. -->

## Goal

Denne epicen gir brukeren et ærlig bilde av hvor langt hen er kommet mot poengmålet sitt. Kjernen er at Trumf-poeng ikke blir reelle EuroBonus-poeng før 200 Trumf-kroner er opptjent og overført — inntil da er de bare "ventende". Uten dette skillet kan brukeren tro målet er nærmere enn det er. Epicen bygger videre på kort- og Trumf-beregningene fra Epic 2 og leverer tallet og baren som resten av Hjem-skjermen (mål-kort, varsler, tempo i Epic 7) bygger videre på.

## Stories

- Story 3.1: Regel for overførte og ventende Trumf-poeng
- Story 3.2: Fremdriftsbar på Hjem

## Requirements & Constraints

- Fremdriftsbaren skal alltid skille poeng som er overført til EuroBonus fra Trumf-poeng som venter på overføring (under 200 Trumf-kroner opptjent).
- Overføring skjer per hele 200 Trumf-kroner opptjent (13,5 poeng per Trumf-krone); resten under 200 er ventende. Eksempel: 200 Trumf-kroner gir 2 700 poeng.
- Hvis Trumf ikke er koblet til EuroBonus med automatisk overføring, skal Trumf-poeng ikke regnes med som overført eller ventende i det hele tatt.
- Appen skal aldri overestimere poeng — usikre eller grensetilfelle-beregninger rundes alltid nedover.
- Grensetilfellene 0, 199,99, 200 og 400 Trumf-kroner skal gi korrekt resultat og være testdekket.
- Når baren vises for en skjermleser, skal den formidle begge tall i klartekst (eksempel: "62 400 av 180 000 poeng, 14 400 venter på overføring").
- Fargen i baren er aldri det eneste signalet mellom overført og ventende — det skal også finnes tekstetikett med tall.
- Baren skal ikke animeres når brukerens system har "reduser bevegelse" aktivert.
- Baren skal håndtere at poengsummen overstiger målet uten å gå i feil eller vises over 100 %.
- Tall vises i norsk format (f.eks. `62 400`).

## Technical Decisions

- Skillet mellom overført og ventende Trumf-poeng regnes i den rene domenekjernen (ingen database- eller klokke-tilgang i funksjonen selv — all inndata gis som argumenter).
- "Poeng nå" og fremdriften skal alltid summeres fra allerede lagrede poengtransaksjoner pluss brukerens startverdier — aldri regnes om fra bunnen av et nytt kjøp eller en ny forespørsel.
- Hver poengtransaksjon for Trumf lagrer også Trumf-kroner (i øre), slik at 200-grensen for overføring kan beregnes fra lagrede data uten å gå via kjøpshistorikken på nytt.
- All avrunding skjer nedover og kun i domenekjernen; ingen andre lag runder av eller regner om poeng.

## UX & Interaction Patterns

- Fremdriftsbaren har to segmenter: en aksentfarget del for overførte poeng og en gråere, mindre "sikker" del for ventende Trumf-poeng, lagt på et sporfelt.
- Begge segmenter har alltid en tekstetikett med tall under baren, pluss et samlet tall — aldri bare farge.
- Ventende-segmentet merkes eksplisit som "venter på overføring (under 200 Trumf-kroner)".
- Baren og hovedtallet ligger i hovedtall-kortet på Hjem, med tempolinje under (tempo selv hører til Epic 7, men baren skal plasseres slik at den naturlig leder videre til den).
- Trykk på hovedtallet/baren åpner Mål-detalj.

## Cross-Story Dependencies

- Forutsetter at Epic 2 (Story 2.4, registrering av kjøp) lagrer én poengtransaksjon per kilde (kort og Trumf) inkludert Trumf-kroner i øre — Story 3.1 bygger direkte på dette datagrunnlaget.
- Forutsetter Epic 1 (Story 1.6) der Hjem allerede viser et startpunkt for "poeng nå" fra brukerens startverdier, før noen kjøp er registrert.
- Epic 7 (tempo, Companion Ticket, Fly Premium, halvveis-varsel) bruker det overført/ventende-skillet som etableres her som grunnlag for egne beregninger og varsler.
