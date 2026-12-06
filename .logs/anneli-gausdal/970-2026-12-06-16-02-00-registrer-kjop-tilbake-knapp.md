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

## 2026-12-06 kl. 16:08 — Anneli Gausdal

### Oppgave
Oppfølging: "vil at det skal være en mindre knapp. eventuelt å slette knappen helt,
og legge til en meny-linje nederst under lagre." Valgte den første, klarere
preferansen (mindre knapp) -- ikke alternativet (fjern helt + egen bunnmeny under
Lagre-knappen), som er en større, tvetydig layoutendring (to faste bunn-elementer
stablet) som ikke var entydig bedt om.

### Plan
Se `_bmad-output/implementation-artifacts/spec-registrer-kjop-tilbake-lenke-mindre.md`.
Ny, lett `.lenke-tilbake`-klasse (ingen bakgrunn/kant, meta-font) i stedet for
`.knapp-sekundaer`. `--spacing-tap-min` beholdt som `min-height` (padding, ikke
synlig boks) for WCAG-trykkflatekravet.

### Resultat
`npm run lint`/`tsc --noEmit` 0 feil, `npm test` 281/281 (ingen testendring
nødvendig). Docker-verifisering: bekreftet HTML viser `class="lenke-tilbake"` og at
kompilert CSS faktisk inneholder regelen.

**Landet i 2 commits** på `claude/eager-carson-eldvjj`: 4b79335 (koden),
c0f057d (spec til `done`).

### Åpne punkter
- Anneli bør selv bekrefte i en ekte nettleser at lenken nå ser tilstrekkelig liten
  ut, eller om hun fortsatt vil ha det andre alternativet (fjern helt + bunnmeny
  under Lagre-knappen) i stedet.
- Ikke pushet til GitHub ennå.

Speiles i `issues.md`.
