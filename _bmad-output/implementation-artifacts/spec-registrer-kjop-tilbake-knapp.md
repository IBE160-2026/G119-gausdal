---
title: 'Registrer kjøp -- tilbake-knapp til Hjem'
type: 'feature'
created: '2026-12-06'
status: 'done'
route: 'oneshot'
review_loop_iteration: 0
context: []
---

<frozen-after-approval reason="human-owned intent — do not modify unless human renegotiates">

## Intent

**Problem:** `/registrer-kjop` ligger utenfor `(app)`-rutegruppen (se eksisterende
kommentar i `page.tsx`: fast primærknapp i stedet for fanelinjen, samme mønster som
`/oppsett`) og har derfor ingen fanelinje å navigere tilbake med. Anneli ba om: "det
bør være en tilbake-knapp under registrer kjøp som går tilbake til hjem."

**Approach:** En enkel `<Link href="/">Tilbake til Hjem</Link>` rett under
`<h1>Registrer kjøp</h1>`, samme `.knapp-sekundaer`-stil som "Registrer
kjøp"-lenken på Hjem/Kjøp allerede bruker (DESIGN.mds button-secondary) -- IKKE fast
posisjonert, siden den faste bunnplassen allerede er Lagre-knappens (`.knapp-fast` i
`RegistrerKjopForm`).

**Aldri:** ikke brukt `router.back()`/nettleserhistorikk -- en vanlig lenke til `/`
er enklere og forutsigbar uansett hvordan brukeren kom til siden (f.eks. direkte
URL), samme filosofi som appens øvrige navigasjon (alltid faste lenker, ingen
history-avhengig tilbake-logikk noe sted i kodebasen).

</frozen-after-approval>

## Implementation Notes

Implementert direkte (liten endring, ingen dispatch, ingen egen review-runde).

**Endret:** `src/app/registrer-kjop/page.tsx` (ny `Link`-import + lenke),
`tests/registrer-kjop-page.test.ts` (1 ny test).

**Verifisering utført av meg:** `npm run lint`/`tsc --noEmit` 0 feil, `npm test`
281/281 (opp fra 280, 1 ny). Docker-verifisering: logget inn som
`petter@eksempel.test`, bekreftet `/registrer-kjop` viser "Tilbake til Hjem" med
`href="/"` og riktig `.knapp-sekundaer`-klasse.
