# Registrer kjøp — tilbake-knapp

## 2026-12-06 kl. 16:02 — Anneli Gausdal

### Oppgave
Anneli ba om: "det bør være en tilbake-knapp under registrer kjøp som går tilbake
til hjem." `/registrer-kjop` ligger utenfor `(app)`-rutegruppen (fast primærknapp i
stedet for fanelinjen, samme mønster som `/oppsett`) og hadde derfor ingen måte å
navigere tilbake til Hjem uten nettleserens egen tilbake-knapp.

### Plan
Se `_bmad-output/implementation-artifacts/spec-registrer-kjop-tilbake-knapp.md`. En
enkel `<Link href="/">Tilbake til Hjem</Link>` rett under `<h1>`, samme
`.knapp-sekundaer`-stil som "Registrer kjøp"-lenken på Hjem/Kjøp — ikke fast
posisjonert, siden bunnplassen allerede er Lagre-knappens (`.knapp-fast`).

### Resultat
`npm run lint`/`tsc --noEmit` 0 feil, `npm test` 281/281 (opp fra 280, 1 ny test).
Docker-verifisering: logget inn som `petter@eksempel.test`, bekreftet
`/registrer-kjop` viser "Tilbake til Hjem" med `href="/"` og riktig
`.knapp-sekundaer`-klasse.

**Landet i 2 commits** på `claude/eager-carson-eldvjj`: 066d397 (koden + test),
f37afec (spec til `done`).

### Åpne punkter
- Anneli bør selv bekrefte i en ekte nettleser at knappen ser riktig ut og faktisk
  tar henne tilbake til Hjem.
- Ikke pushet til GitHub ennå.

Speiles i `issues.md`.
