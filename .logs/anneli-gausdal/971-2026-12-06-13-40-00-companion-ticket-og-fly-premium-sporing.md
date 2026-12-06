# Companion Ticket og Fly Premium — faktisk sporing

## 2026-12-06 kl. 13:40 — Anneli Gausdal

### Oppgave
Anneli testet og fant at Companion Ticket-kortet på Hjem ikke viste noe fremgang selv
etter at hun endret Amex-forbruket til over 150 000 kr i `/oppsett/mal`. Hun ba om at
Companion Ticket spores i KRONER brukt på Amex (mot 150 000/300 000 kr) og Fly Premium
i BONUSPOENG opptjent med Mastercard (mot de fire nivåene 0/75 000/125 000/200 000),
begge basert på registrerte kjøp, ikke bare den statiske startverdien. Hun pekte selv
på at ekte Amex-/Mastercard-forbruk kan være høyere enn det appen registrerer (kortene
kan brukes andre steder) — akseptert, en senere oppdatering hvis videreutviklet.

### Plan
Ny, ren domain-funksjon `nermesteCompanionTicketGrense` (`src/domain/
companion-ticket.ts`), eksakt samme mønster som den eksisterende
`nermesteFlyPremiumNiva`. `(app)/page.tsx`: Companion Ticket-forbruk = startverdi +
SUM(`Kjop.belopOre`) for registrerte Amex Elite-kjøp; Fly Premium-poeng = startverdi +
SUM(`Poengtransaksjon.poeng`, kilde KORT) for registrerte Mastercard Premium-kjøp —
begge filtrert via Prisma-relasjonen (`kort: { kode }`).

### Resultat
`npm run lint`/`tsc --noEmit` 0 feil, `npm test` 255/255 (opp fra 247, 8 nye: 4
domain-tester + 4 Hjem-tester). Egen Docker-verifisering mot Annelis EKTE konto (som
allerede hadde et `amexForbrukOre` over 150 000 kr fra hennes egen testing): Hjem viste
korrekt "180 440 kr brukt på Amex. 119 560 kr igjen til 300 000 kr." (startverdi +
registrerte Amex-kjøp summert riktig — bekrefter at tallet VOKSER når kjøp registreres,
ikke bare viser startverdien). Skrudde kort på `harFlyPremium`/`bonuspoengSiste12Mnd`
for å bekrefte Fly Premium-sporingen også fungerer end-to-end ("poeng igjen til
75 000"), tilbakestilte begge feltene til opprinnelig verdi (`false`/`null`) etterpå —
ingen varig endring på kontoen utover det Anneli selv allerede hadde satt.

Oppdaterte `docs/prosess/README.md`s FR-19/FR-20-rader med den nye commit-hashen.

**Landet i 3 commits** på `claude/eager-carson-eldvjj`: a439957 (koden + tester),
86a9ec4 (spec til `done`), bbcd5f7 (FR-tabell-oppdatering).

### Åpne punkter
- Anneli bør selv bekrefte i en ekte nettleser: endre Amex-forbruket i
  `/oppsett/mal` og se Companion Ticket-kortet på Hjem oppdatere seg, registrer et
  Amex-kjøp og se tallet øke ytterligere. Samme for Fly Premium/Mastercard hvis hun
  skrur på `harFlyPremium` i oppsettet.
- Ikke pushet til GitHub ennå.

Speiles i `issues.md`.
