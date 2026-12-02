# Epic 2 Context: Registrere kjøp og se poengene

<!-- Compiled from planning artifacts. Edit freely. Regenerate with compile-epic-context if planning docs change. -->

## Goal

Bruker registrerer et kjøp med et manuelt skjema og ser nøyaktig hvor mange poeng det ga, fordelt på kilde (kort og Trumf), med en tydelig sum. Bruker kan rette eller slette et kjøp, og poengene regnes på nytt. Satser og butikker ligger som data, ikke hardkodet, og regelmotoren for kort- og Trumf-poeng er testet mot en tabell med forventede verdier regnet for hånd. Dette er fundamentet appen bygger videre på: fremdrift (Epic 3), anbefaling (Epic 4) og tempo (Epic 7) summerer eller gjenbruker det denne epicen lagrer og beregner.

## Stories

- Story 2.1: Satser og butikker som data
- Story 2.2: Regelmotor for kortpoeng
- Story 2.3: Regelmotor for Trumf-poeng
- Story 2.4: Registrere kjøp med skjema og se poengfordelingen
- Story 2.5: Se kjøpslisten
- Story 2.6: Rette og slette et kjøp

## Requirements & Constraints

- Bruker kan registrere et kjøp med manuelt skjema uten KI (beløp, butikk, kort, dato), og krysse av for Trippel-Trumf-torsdag ved registrering. Avkryssingen er bare mulig når kjøpsdatoen er en torsdag.
- V1 regner bare kjøp i norske kroner; andre valutaer får en forklaring i stedet for en beregning.
- Bruker kan redigere og slette et kjøp; poeng og fremgang regnes på nytt.
- Bruker ser en liste over registrerte kjøp med beregnet poeng per kjøp, nyest først.
- Kjøpshistorikk er privat per bruker og slettes med kontoen; spørringer filtreres alltid på innlogget bruker.
- Regelmotoren beregner bonuspoeng per kilde og kjøp: Amex Elite 20 poeng per 100 kr, Mastercard Premium 15 poeng per 100 kr, i norske kroner, i de ni navngitte Trumf-butikkene (MENY, KIWI, SPAR, Joker, CC Mat, Jacob's, Lerøy Mat, Nærbutikken, Gigaboks).
- Trumf-bonus er 1 % av beløpet (3 % på Trippel-Trumf-torsdag), og hver Trumf-krone gir 13,5 EuroBonus-poeng. Poeng overføres ved 200 opptjente Trumf-kroner; under det er de ventende.
- Satser og regler lagres som konfigurerbare data med kilde og dato for verifisering, slik at en satsendring ikke krever kodeendring (SK-5).
- Appen overestimerer aldri poeng: der beregningen er usikker rundes det ned (NFR-8). I testtabellen med 10–15 kjøp (regnet for hånd og kontrollert mot offisielle kilder) overstiger estimatet aldri forventet verdi med mer enn ett poeng per kjøp.
- Etter lagring vises poengene fordelt på kilde (kort og Trumf) med en sum.
- Norsk grensesnitt og norsk tallformat.

## Technical Decisions

- All poengberegning skjer i `src/domain/`: rene funksjoner som tar sats, kjøp og tid som argument, og som aldri importerer fra `src/app/`, Prisma, `fetch`, miljøvariabler eller `Date.now()`. Håndheves med lint-regel.
- Satser lagres i tabellen `Sats` (kilde, poengtype, poeng per 100 kr, gyldig fra/til, kilde-URL, verifisert dato); `src/app/` leser aktive satser og sender dem inn som argument. Ingen sats-tall hardkodes i `domain/`.
- Beløp lagres som heltall i øre; poeng er heltall. All avrunding skjer i `domain/`, alltid nedover. Kortpoeng = beløp i øre × sats per 100 kr ÷ 10 000, rundet ned per kjøp og kilde. Trumf-bonus rundes ned til hele øre, og Trumf-poeng (× 13,5) rundes ned til hele poeng. Trippel-Trumf (3 %) er bare gyldig når kjøpsdatoen er en torsdag.
- Ved lagring beregner `domain/` poengene, og `app/` lagrer én `Poengtransaksjon` per kjøp og kilde med `sats_id` som ble brukt. Trumf-transaksjonen lagrer også Trumf-kroner i øre (brukes av Epic 3 til å skille overført/ventende). Rediger og slett regner transaksjonene for kjøpet på nytt i én databasetransaksjon. Hjem, liste og tempo summerer alltid lagrede transaksjoner pluss startverdier, aldri en ny beregning.
- Tabellene `Sats`, `Butikk`, `Kjop` og `Poengtransaksjon` opprettes i denne epicen via Prisma-migreringer; `Butikk` har felt for om Amex godtas (brukes først i Epic 4).
- Tester navngis med kravet de dekker (FR-/AR-ID) og kjøres uten nøkler og nettverk.

## UX & Interaction Patterns

- Kjøpsrad (liste): butikk og dato, beløp og kort, poeng til høyre. Estimerte tall (Trumf) har «ca.» foran.
- Poengfordeling: en rad per kilde (kort, Trumf) og en sum nederst.
- Tom kjøpsliste viser en rolig tom tilstand med knappen «Registrer første kjøp».
- Butikk utenfor de ni gir meldingen «Denne butikken gir ikke Trumf-poeng i appen ennå.»; kortpoeng regnes likevel.
- Tallfelt bruker talltastatur med komma som desimaltegn; skjemafeil knyttes til feltet.
- Sletting av kjøp bekreftes i et bunnark (maks ett nivå, lukkes med sveip ned eller «Avbryt»).
- Norsk tallformat (`90 000`, `13,5`), ingen utropstegn, «ca.» på alle estimater.

## Cross-Story Dependencies

- Story 2.1 (satser og butikker som data) må være på plass før 2.2 og 2.3 (regelmotorene leser satser) og før 2.4 (skjemaet slår opp butikk for Trumf-berettigelse).
- Story 2.2 og 2.3 (regelmotor for kort- og Trumf-poeng) må finnes før 2.4, som kaller dem for å beregne og lagre poengtransaksjoner.
- Story 2.4 oppretter `Kjop`/`Poengtransaksjon` og lagringsflyten som 2.5 (liste) og 2.6 (rediger/slett) bygger videre på.
- Trumf-kroner i øre, lagret i 2.3/2.4, er inngangsdata for Epic 3 Story 3.1 (regel for overført/ventende).
- Epic 4 (anbefaling før kjøp) gjenbruker samme regelmotor (`domain/`) som bygges i 2.2 og 2.3.
- Epic 6 (fritekst) og Epic 7 (tempo/prognose) forutsetter lagringsmodellen og poengtransaksjonene fra denne epicen.
