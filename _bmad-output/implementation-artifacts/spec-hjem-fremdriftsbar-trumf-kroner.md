---
title: 'Fremdriftsbaren viser ventende Trumf-kroner'
type: 'feature'
created: '2026-12-05'
status: 'done'
route: 'oneshot'
review_loop_iteration: 0
context: []
---

<frozen-after-approval reason="human-owned intent — do not modify unless human renegotiates">

## Intent

**Problem:** Anneli testet Hjem og spurte om "ca. XX poeng venter" var EuroBonus-poeng
(det er det -- et estimat, samme enhet som poengmålet), og foreslo en mindre tekst under
som også viser hvor mange Trumf-kroner dette utgjør -- lettere å se hvor langt man er
fra neste 200-kroners-overføring enn bare et poeng-estimat.

**Approach:** `beregnOverfortOgVentendeTrumfPoeng` (Story 3.1, `src/domain/trumf.ts`)
regner allerede ut restbeløpet under neste grense internt (`ventendeKronerOre`) -- det
kastes bare bort i dag. Legg det til i returtypen, slik at `Fremdriftsbar` (Story 1.6,
allerede forward-kompatibel) kan vise det som en liten tilleggslinje: "{X}
Trumf-kroner venter på overføring", synlig BARE når `ventende > 0`. Samme info legges
til i `aria-live`-/`aria-label`-teksten (UX-DR13: ny info skal ikke bare være visuell).

- `src/domain/trumf.ts`: `OverfortOgVentendeTrumfPoeng` får et nytt felt
  `ventendeKronerOre: number` (0 når `trumfKoblet` er usann, samme filosofi som de to
  andre feltene).
- `src/app/(app)/page.tsx`: videresender `ventendeKronerOre` til `Hovedtallkort`.
- `src/app/components/hovedtallkort.tsx`: ny prop, videresendt uendret til
  `Fremdriftsbar`.
- `src/app/components/fremdriftsbar.tsx`: ny prop `ventendeKronerOre: number`. Ny,
  lokal `formaterTrumfKroner()`-hjelpefunksjon (samme øre->kroner-mønster som
  `kjopsrad.tsx`s `formaterBelop`, men uten " kr"-suffiks siden "Trumf-kroner" selv er
  enhetsordet). Ny `<p>`-linje (samme stil som `.fremdriftsbar__forklaring`, men
  mindre/sekundær) vist BARE når `ventende > 0`. `aria-label`/skjermleser-teksten
  utvides til f.eks. "X av Y poeng, Z venter på overføring (W Trumf-kroner)".

**Aldri:** ingen endring i selve overført/ventende-regelen eller avrundingen (begge
allerede riktige og testet, Story 3.1) -- bare ett nytt, uendret videreformidlet tall.

</frozen-after-approval>

## Implementation Notes

Implementert direkte (liten endring, ingen dispatch til egen agent, ingen egen
review-runde — svarer direkte på en konkret, avgrenset forespørsel fra Anneli under
hennes egen nettleser-testing).

**Endret:** `src/domain/trumf.ts` (nytt `ventendeKronerOre`-felt på
`OverfortOgVentendeTrumfPoeng`), `src/app/(app)/page.tsx`/`src/app/components/
hovedtallkort.tsx` (videreformidler uendret), `src/app/components/fremdriftsbar.tsx`
(ny lokal `formaterTrumfKroner()`, ny `<p className="fremdriftsbar__trumf-kroner">`-
linje vist bare når `ventende > 0`, samme info lagt til i `aria-label`/
skjermleser-teksten). `src/app/tema.css` (ny klasse). Oppdaterte
`tests/domain/trumf.test.ts` (nytt felt i alle `toEqual`), `tests/hovedtallkort.test.ts`
(ny prop + en ny test for komma-desimal-formatering), `tests/hjem-page.test.ts`
(oppdatert forventet aria-label-streng).

**Verifisering utført av meg:** `npm run lint`/`tsc --noEmit` 0 feil, `npm test`
238/238 grønt (opp fra 237, 1 ny). Egen Docker-verifisering mot ekte Postgres: satte
`petter@eksempel.test`s `trumfKronerOre`-startverdi til 25 000 øre (250 kr) for å gi et
ventende-segment, hentet Hjem på nytt — bekreftet i selve HTML-en:
"venter på overføring (93,30 Trumf-kroner)" (summen av startverdi + eksisterende
kjøpsdata på kontoen), nøyaktig samme tekst i både den synlige linjen og
`aria-label`-en, med riktig komma-desimal. **Merk:** dette endrer Annelis
testbrukers lagrede startverdi varig i den lokale databasen — hvis hun hadde satt opp
en annen verdi selv for egen testing, er den nå overskrevet til 25 000 øre.