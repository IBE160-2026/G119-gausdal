---
title: 'Anbefalingsmotor'
type: 'feature'
created: '2026-12-05'
status: 'done'
route: 'oneshot'
review_loop_iteration: 0
context: []
---

<frozen-after-approval reason="human-owned intent — do not modify unless human renegotiates">

## Intent

**Problem:** Ingen kode kan si HVILKET kort som gir flest poeng i en gitt butikk for et
gitt beløp -- `beregnKortpoeng` (Story 2.2) regner poeng for ETT kort om gangen, men
ingenting rangerer flere kort mot hverandre eller tar hensyn til at Amex ikke godtas
overalt (FR-23). Uten dette kan Epic 4s "Før kjøp"-skjerm (Story 4.2) ikke anbefale noe.

**Approach:** Ny ren funksjon i en ny fil `src/domain/anbefaling.ts`:

```
beregnAnbefaltKort(
  belopOre: number,
  kortKandidater: { kortId: string; satsPer100Kr: number; godtas: boolean }[],
): {
  kort: { kortId: string; poeng: number; godtas: boolean }[];
  anbefaltKortId: string | null;
}
```

- Regner `beregnKortpoeng(belopOre, satsPer100Kr)` (Story 2.2, gjenbrukt uendret) for
  HVERT kandidatkort, uavhengig av `godtas`.
- `anbefaltKortId` = kandidaten med HØYEST poeng blant de der `godtas` er sann. Ved
  uavgjort poengsum vinner den FØRSTE godtatte kandidaten i listen (enkel, deterministisk
  regel). `null` hvis INGEN kandidat godtas (ingen kort kan brukes her).
- `godtas` er alltid et argument satt av kalleren -- funksjonen vet ingenting om Amex
  eller Mastercard spesifikt (SK-5/AR-4, samme kilde-agnostiske filosofi som
  `kortpoeng.ts`). FR-23s regel ("Amex godtas i NorgesGruppen/Coop, ellers Mastercard")
  er et Butikk-oppslag Story 4.2 gjør FØR den kaller denne funksjonen -- ikke noe denne
  historien bygger.
- Ett kort i listen (FR-2: brukeren har bare ett kort) -> trivielt "anbefalt" (med
  mindre `godtas` er usann, da er `anbefaltKortId` null selv med bare én kandidat).

**Trumf-poeng (FR-22s "resultatet viser poeng per kort OG Trumf-poeng"):** regnes HELT
UENDRET av de eksisterende `beregnTrumfBonusOre`/`beregnTrumfPoeng` (Story 2.3) --
denne historien bygger IKKE en ny Trumf-vei, bare kort-rangeringen. Kalleren (Story 4.2)
komponerer de to resultatene sammen til det brukeren faktisk ser, akkurat som
`kjop-validering.ts` allerede komponerer flere domain-funksjoner. "Årsaken" bak 0
Trumf-poeng (ikke koblet, ELLER butikk utenfor de ni) er allerede to separate booleanske
argumenter kalleren har -- ingen ny domain-output for dette i denne historien.

**Eksempel (fra AC, viser hele kjeden -- bare `beregnAnbefaltKort`-delen er ny kode):**
800 kr hos KIWI, begge kort: `beregnAnbefaltKort(80000, [{kortId:'amex', satsPer100Kr:20,
godtas:true}, {kortId:'mc', satsPer100Kr:15, godtas:true}])` ->
`{ kort: [{kortId:'amex', poeng:160, godtas:true}, {kortId:'mc', poeng:120,
godtas:true}], anbefaltKortId: 'amex' }`. Trumf (uendret, gjenbrukt):
`beregnTrumfBonusOre(80000, 1, true)` = 800 øre (8 Trumf-kroner),
`beregnTrumfPoeng(800, 13.5)` = 108 poeng.

**Aldri:** ingen database-/klokke-tilgang (AR-2). Ingen UI-tekst/forklaringsstreng
returnert (skjema-bekymring, Story 4.2). Ingen Trippel-Trumf-hensyn i denne
anbefalingen -- AC-eksempelet bruker bare normalsatsen, og "Før kjøp" har ingen
Trippel-Trumf-avkrysning (ulikt Registrer kjøp). Ingen kobling til `(app)/for-kjop`
eller noe skjema -- det er Story 4.2s ansvar.

</frozen-after-approval>

## Implementation Notes

Implementert direkte (liten endring, ingen dispatch til egen agent).

**Ny fil:** `src/domain/anbefaling.ts` (`beregnAnbefaltKort`, gjenbruker
`beregnKortpoeng` uendret). `tests/domain/anbefaling.test.ts`: AC-eksempelet (800
kr/KIWI/begge kort), FR-23 (Amex ikke godtatt), FR-2 (ett kort), ett-kort-godtas-ikke,
uavgjort-tiebreak (2 og 3 kandidater), ingen-kandidat-godtas, lavere-poeng-vinner-pga-
akseptanse, tre kandidater med blandet godtas, 0 kr, tom liste, kilde-agnostisk sats.

**Verifisering utført av meg:** regnet gjennom AC-eksempelet for hånd før koden ble
skrevet (160/120/108 poeng, 8 Trumf-kroner — selve Trumf-delen testes ikke her, kun
dokumentert i Intent, siden den er helt uendret gjenbruk av `trumf.test.ts`s allerede
dekkede funksjoner). `npm run lint`/`tsc --noEmit` 0 feil, `npm test` grønt.

**Etter review-runden:** 4 funn rettet (fjernet en test som ikke faktisk kalte den nye
funksjonen — duplisert Trumf-dekning, ikke ny dekning; en dokumentasjonskommentar om at
`kortId` må være unik; to nye tre-kandidat-tester), 2 avvist. `npm run lint`/`tsc
--noEmit` 0 feil, `npm test` 201/201 grønt (opp fra 189).

## Review Triage Log

1 blind-hunter-gjennomgang (oneshot-ruten), 6 funn.

1. Spec-notatene sa "12 tester", filen hadde 11. **Verdikt: low, trivielt.** **Rute:
   patch** — rettet tallet (nå 201/201 etter de to nye tre-kandidat-testene).
2. Ingen test for negativt `belopOre`. **Verdikt: ikke oppnåelig** — ingen refusjons-/
   kreditflyt finnes i appens design (samme presedens som Story 2.2/2.3s identiske,
   avviste funn). **Avvist.**
3. Duplikat `kortId` i kandidatlisten er ikke vaktet/testet. **Verdikt: low, reelt men
   garantert unikt i praksis** (BrukerKort er `@@unique([brukerId, kortId])`, Story
   1.4). **Rute: patch** — lagt til en dokumentasjonskommentar i stedet for en
   kjøretids-vakt (ingen reell kalle-vei kan sende duplikater).
4. Ingen test for `NaN`/ugyldig sats. **Verdikt: ikke oppnåelig** — satsen kommer alltid
   fra en verifisert, positiv `Sats.verdi`-rad (samme "stol på kalleren"-presedens som
   Story 2.2/2.3/3.1). **Avvist.**
5. Alle tester brukte høyst 2 kandidater, selv om funksjonen er N-generisk. **Verdikt:
   low-medium, rimelig.** **Rute: patch** — to nye tre-kandidat-tester (blandet godtas,
   uavgjort mellom to av tre).
6. "Trumf-delen"-testen kalte aldri selve `beregnAnbefaltKort` — dupliserte eksisterende
   dekning fra `trumf.test.ts` uten å teste noe NYTT. **Verdikt: medium, reelt** (villedende
   testnavn/-antall). **Rute: patch** — fjernet (selve AC-eksempelet er fortsatt
   dokumentert i Intent-teksten, bare ikke som en test som ikke tester denne filen).