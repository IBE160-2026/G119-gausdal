---
title: 'Kjøpsrad viser poeng-fordeling (kort/Trumf)'
type: 'feature'
created: '2026-12-05'
status: 'done'
route: 'oneshot'
review_loop_iteration: 0
context: []
---

<frozen-after-approval reason="human-owned intent — do not modify unless human renegotiates">

## Intent

**Problem:** Anneli foreslo (under egen nettleser-testing 2026-12-05) at Kjøp-fanens
rader bør dele opp poengsummen i kort- og Trumf-andel, i stedet for bare én samlet sum
-- lettere å se hvor mye hver kilde faktisk bidro med per kjøp.

**Approach:** `Kjopsrad` (Story 2.5) tok tidligere en allerede-summert `poengSum`/
`visCa`-props-par fra kallerne. Endret til å ta `kortPoeng`/`trumfPoeng` hver for seg --
komponenten regner selv summen (hovedlinjen, uendret) og en NY fordelingslinje under
("{kortPoeng} poeng kort + {evt. ca.}{trumfPoeng} poeng Trumf"), alltid vist (selv ved
0 Trumf-poeng, samme "aldri skjul et null"-filosofi som `Poengfordeling`). "ca." på
Trumf-delen bruker samme regel som før (`trumfPoeng > 0`), nå bare anvendt per-del i
stedet for bare på summen.

Samtidig: reformulerte Hjems fremdriftsbar-tekst (fra forrige økts Trumf-kroner-
tillegg) -- Anneli påpekte at en egen, etterfølgende "X Trumf-kroner venter på
overføring"-setning lett kunne misforstås som et TILLEGG til poengene i stedet for
selve grunnlaget for dem. Flyttet Trumf-kroner-parentesen til å stå RETT ETTER
poeng-tallet den forklarer: "{ventende} poeng ({Trumf-kroner} Trumf-kroner) venter på
overføring" (både i visningen og `aria-label`).

**Berørte filer:** `src/app/components/kjopsrad.tsx` (ny props-form + fordelingslinje),
`src/app/(app)/kjop/page.tsx` + `src/app/registrer-kjop/page.tsx` (sender nå
`kortPoeng`/`trumfPoeng` i stedet for `poengSum`/`visCa` -- `beregnKjopsradPoeng` i
begge filer, fortsatt bevisst duplisert per spec-2-5s opprinnelige scope-avgjørelse),
`src/app/components/fremdriftsbar.tsx` (omformulert tekst, fjernet den nå overflødige
`.fremdriftsbar__trumf-kroner`-linjen/klassen), `src/app/tema.css` (ny
`.kjopsrad__fordeling`, fjernet `.fremdriftsbar__trumf-kroner`).

**Aldri:** ingen endring i selve poeng-/Trumf-beregningen (AR-6: tallene kommer
uendret fra allerede lagrede `Poengtransaksjon`-rader) -- bare presentasjon.

</frozen-after-approval>

## Implementation Notes

Implementert direkte (liten, avgrenset endring, ingen dispatch, ingen egen
review-runde — svarer på to konkrete forslag fra Anneli under hennes egen
nettleser-testing).

**Verifisering utført av meg:** `npm run lint`/`tsc --noEmit` 0 feil, `npm test`
240/240 grønt (opp fra 238, 2 nye — fordelingslinje-tester i `tests/kjopsrad.test.ts`,
pluss oppdaterte `aria-label`-forventninger i `tests/hovedtallkort.test.ts`/
`tests/hjem-page.test.ts`). Egen Docker-verifisering mot ekte Postgres: bekreftet i
nettleseren at Hjem nå viser "1 259 poeng (93,30 Trumf-kroner) venter på overføring"
som én sammenhengende setning, og at Kjøp-fanen viser "X poeng kort"/"Y poeng Trumf" på
alle 10 eksisterende kjøpsrader på testkontoen.