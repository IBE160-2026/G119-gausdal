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

## 2026-12-06 kl. 13:44 — Anneli Gausdal

### Oppgave
Oppfølging av samme funksjonsområde: "man bør jo også kunne legge til utløpsdato på
siden 'meg' slik at dette også vises på hjem" — Companion Ticket-kortet viste til nå
bare en fast "Utløpsdato er ikke satt ennå."-tekst, uten noe sted å faktisk sette den.

### Plan
Se `_bmad-output/implementation-artifacts/spec-companion-ticket-utlopsdato.md`. Nytt
nullable felt `companionTicketUtlopsdato` på `BrukerProfil` (ekte migrering), egen
server-handling + skjema på Meg (`companion-ticket-handlinger.ts`/`-form.tsx`, separat
fra `lagreMal()` som deles med onboardingen), Hjems `companionTicketStatus` bygger nå
en `utlopsdatoTekst` fra det faktiske feltet.

### Resultat
`npm run lint`/`tsc --noEmit` 0 feil, `npm test` 263/263 (opp fra 255, 8 nye: 4 for
server-handlingen i egen testfil `tests/companion-ticket-handlinger.test.ts`, 3 for
Meg-seksjonen, 2 for Hjem-teksten — én talt dobbelt i forrige runde).

Docker-verifisering mot EKTE data på `petter@eksempel.test`s konto: logget inn via
`/api/auth/sign-in/email`, bekreftet Hjem viste "Utløpsdato er ikke satt ennå." før
endring, satte datoen direkte i databasen (simulerer skjemalagring via samme felt
skjemaet skriver til), bekreftet Hjem viste "Utløper 15. mars 2027." og at
Meg-siden forhåndsutfylte skjemaet med `value="2027-03-15"`, tilbakestilte feltet til
`NULL` etterpå — ingen varig endring på den delte kontoen.

**Landet i 2 commits** på `claude/eager-carson-eldvjj`: b973c99 (koden + migrering +
tester), e3dfc70 (spec til `done`).

### Åpne punkter
- Anneli bør selv bekrefte i en ekte nettleser: sett en utløpsdato på Meg, bekreft at
  "Lagret." vises, at datoen fortsatt står der ved gjenbesøk, og at Hjem viser
  "Utløper ...". Prøv også å tømme feltet og bekrefte at Hjem går tilbake til
  "ikke satt ennå."
- Ikke pushet til GitHub ennå.

Speiles i `issues.md`.

## 2026-12-06 kl. 14:15 — Anneli Gausdal

### Oppgave
Fortsettelse: "dersom man kommer under grensen på 150 000 kr brukt på american
express, bør det ikke være mulig å legge til utløpsdato, og det bør stå i 'hjem'
'Ingen Companion-ticket opptjent'." Utløpsdatoen (forrige seksjon) kunne til nå
settes/vises uavhengig av om noen billett faktisk var opptjent.

### Plan
Se `_bmad-output/implementation-artifacts/spec-companion-ticket-grense-for-opptjening.md`.
Ny domain-funksjon `harOpptjentCompanionTicket` (150 000 kr-grensen, ulikt Fly
Premiums "nivå 1 = 0+"). Hjem viser "Ingen Companion Ticket opptjent." under
grensen. Meg henter nå samme Amex-forbrukssum som Hjem og skjuler
utløpsdato-skjemaet helt til grensen er nådd.

### Resultat
`npm run lint`/`tsc --noEmit` 0 feil, `npm test` 269/269 (opp fra 263, 6 nye: 4
domain-tester for `harOpptjentCompanionTicket`, 1 Hjem-test for "under grensen", 1
Meg-test for skjult seksjon under grensen — pluss 3 eksisterende tester justert til
å ligge over/under grensen med vilje).

Docker-verifisering mot EKTE data på `petter@eksempel.test`s konto, som i dag
faktisk ligger UNDER grensen (startverdi 134 054 kr + 1 813,57 kr registrerte
Amex-kjøp = 135 867,57 kr): bekreftet Hjem viser "Ingen Companion Ticket opptjent"
og Meg IKKE viser utløpsdato-skjemaet. Satte `amexForbrukOre` midlertidig til
160 000 kr, bekreftet Hjem viste fremgangstekst + en allerede lagret dato fra
tidligere testing ("Utløper 31. desember 2027.", upåvirket av denne endringen) og at
Meg nå viste skjemaet, tilbakestilte feltet til sin opprinnelige verdi etterpå.

**Landet i 2 commits** på `claude/eager-carson-eldvjj`: 579bc2d (koden + tester),
cd4b52c (spec til `done`).

### Åpne punkter
- Anneli bør selv bekrefte i en ekte nettleser: reduser Amex-startverdien under
  150 000 kr i `/oppsett/mal` eller Meg og se at Companion Ticket-kortet på Hjem går
  til "Ingen Companion Ticket opptjent" og at utløpsdato-skjemaet forsvinner fra Meg.
- Ikke pushet til GitHub ennå.

Speiles i `issues.md`.

## 2026-12-06 kl. 14:55 — Anneli Gausdal

### Oppgave
Fortsettelse: "det bør også vises en bar som viser progresjon på både companion
ticket og flypremium. en bar som viser progresjon til neste companion ticket hvis
man allerede har en. og en bar som viser progresjon til neste nivå på flypremium og
nåværende nivå." Begge kortene viste til nå bare tekst, ingen visuell fremgang som
Poengmålets `Fremdriftsbar`.

### Plan
Se `_bmad-output/implementation-artifacts/spec-companion-ticket-og-fly-premium-progresjonsbar.md`.
Ny, valgfri `fremgang`-prop på `Malkort` (enkel ett-segments bar, ulikt Trumfs
tosegment-`Fremdriftsbar`). Companion Ticket: baren vises bare når billetten er
opptjent, mot neste grense. Fly Premium: baren vises alltid (nivå 1 er "0+"), og
statusteksten får et "Nivå N."-prefiks. Nye domain-funksjoner
`companionTicketBand`/`flyPremiumBand` gir båndets gulv/tak.

### Resultat
`npm run lint`/`tsc --noEmit` 0 feil, `npm test` 280/280 (opp fra 269, 11 nye: 4+4
domain-tester, 4 Hjem-tester for bar-tilstedeværelse/skjuling og riktig prosent).

Docker-verifisering mot EKTE data på `petter@eksempel.test`s konto (som i dag ligger
rett over Companion Ticket-grensen, 152 245 kr brukt på Amex): skrudde kort på
`harFlyPremium`/`bonuspoengSiste12Mnd` (100 000) for et midt-i-nivå-eksempel,
bekreftet begge barene viste korrekt matematikk (Companion Ticket: "152 245 av
300 000 kr brukt på Amex", ca. 1,5 %; Fly Premium: "Nivå 2: 100 081 av 125 000
poeng", ca. 50,2 % — begge regnet for hånd og stemte), tilbakestilte feltene til sin
opprinnelige verdi etterpå.

**Landet i 2 commits** på `claude/eager-carson-eldvjj`: 78b2829 (koden + tester),
14118ad (spec til `done`).

### Åpne punkter
- Anneli bør selv bekrefte i en ekte nettleser at barene ser bra ut visuelt (farge,
  avrunding, mørk modus) for begge kortene, ikke bare at tallene stemmer.
- Ikke pushet til GitHub ennå.

Speiles i `issues.md`.
