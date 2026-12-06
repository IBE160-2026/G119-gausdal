---
title: 'Registrer kjøp -- mindre tilbake-lenke (ikke en full knapp)'
type: 'feature'
created: '2026-12-06'
status: 'done'
route: 'oneshot'
review_loop_iteration: 0
context: []
---

<frozen-after-approval reason="human-owned intent — do not modify unless human renegotiates">

## Intent

**Problem:** "Tilbake til Hjem"-lenken (se `spec-registrer-kjop-tilbake-knapp.md`)
brukte `.knapp-sekundaer` -- samme fulle knapp-stil (kant, bakgrunn, tap-min høyde)
som "Registrer kjøp"-knappen på Hjem. Anneli ba om: "vil at det skal være en mindre
knapp. eventuelt å slette knappen helt, og legge til en meny-linje nederst under
lagre." Valgte den første, klarere uttalte preferansen (mindre knapp), ikke
alternativet (fjerne helt + egen bunnmeny under Lagre) -- det siste er en større,
tvetydig layoutendring (to faste bunn-elementer stablet) som ikke var entydig bedt om.

**Approach:** Ny, lett `.lenke-tilbake`-klasse (`src/app/tema.css`) -- ingen
bakgrunn/kant, meta-font-størrelse i stedet for body, accent-farget tekst i stedet
for `.knapp-sekundaer`s knapp-fylling. `--spacing-tap-min` beholdes som
`min-height` (padding, ikke en synlig boks) -- WCAG-trykkflatekravet gjelder
uansett hvor liten knappen ser ut visuelt.

**Aldri:** ikke implementert "fjern knappen helt + bunnmeny under Lagre"-
alternativet -- en betydelig større endring (to faste, stablede bunn-elementer)
som krever egen avklaring hvis Anneli fortsatt vil ha den etter å ha sett denne.

</frozen-after-approval>

## Implementation Notes

Implementert direkte (liten endring, ingen dispatch, ingen egen review-runde).

**Endret:** `src/app/tema.css` (+`.lenke-tilbake`),
`src/app/registrer-kjop/page.tsx` (byttet `className` fra `knapp-sekundaer` til
`lenke-tilbake`).

**Verifisering utført av meg:** `npm run lint`/`tsc --noEmit` 0 feil, `npm test`
281/281 (ingen testendring nødvendig -- testen fra forrige spec sjekker bare
`href="/"` og teksten, ikke klassenavnet). Docker-verifisering: bekreftet HTML
viser `class="lenke-tilbake"` og at den kompilerte CSS-fila faktisk inneholder
regelen (`.lenke-tilbake{min-height:var(--spacing-tap-min);...}`).
