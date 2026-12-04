# Registrere kjøp med skjema og se poengfordelingen

## 2026-12-02 kl. 22:20 — Anneli Gausdal

### Oppgave
Bygge Story 2.4: et skjema for å registrere et kjøp (beløp, butikk, kort, dato,
Trippel-Trumf), som lagrer `Kjop` + to `Poengtransaksjon`-rader (kort, Trumf) i én
databasetransaksjon og viser en poengfordeling etterpå. Hjem oppdateres til å summere
inn de nye kortpoengene. Den desidert største historien i Epic 2 så langt — fortsatte
rett etter Story 2.3 på brukerens "ja fortsett".

### Plan
- Full dispatch-rute (ikke oneshot) siden dette er database+domenelogikk+UI samtidig og
  involverer en reell migrering. Grundig egen undersøkelse først: epics.mds AC, FR-8/12/16,
  AR-6, UX-DR9/10/12/14/15, DESIGN.mds "bunnark"-nevning for butikk-/kortvalg.
- Egne designvalg dokumentert i spec-ens Boundaries (ikke spurt brukeren om, siden de ikke
  endrer selve kravet): butikkvalg som nedtrekksliste + "Annen butikk"-fritekst i stedet
  for et eget bunnark-komponent; Trumf-poeng telles ikke inn i Hjems hovedtall ennå (bare
  kortpoeng, siden overført/ventende-skillet kommer i Epic 3); `satsId` er `null` spesifikt
  når butikken er utenfor de ni.
- Spec-en ble stor (~1230 ord, trolig over 1600-token-målet) — presenterte dette ærlig for
  Anneli ved godkjenning siden historien ikke kan splittes uten å bryte selve AC-en; hun
  godkjente å beholde den som én spec.
- Dispatchet implementeringen til en egen agent (stor historie). Egen uavhengig
  verifisering etterpå: lint/tsc/124 tester, og en FERSK Docker-runde med flere
  testtabell-rader enn implementererens egen sjekk (rad 9, 12, 15, et ugyldig beløp, en
  fri "annen butikk"-tekst) — alt stemte, inkludert Hjems nye hovedtall (4 001).
- Kjørte 3 parallelle gjennomganger mot diffen, triagerte 18 funn selv, sendte 11 patcher,
  utsatte 4, avviste 3. Egen ny Docker-runde etter patchene (fremtidsdato-avvisning,
  liten-bokstav "kiwi"-match, "ca. 0 poeng"-grensetilfellet).

### Resultat
**Nye/endrede filer (5 commits):**
- `prisma/schema.prisma` + migrering: `Kjop` (beløp, butikk som fritekst, kort, dato,
  Trippel-Trumf) og `Poengtransaksjon` (kilde KORT/TRUMF, poeng, `satsId`?, Trumf-kroner i
  øre) — med `@@index([brukerId])`/`@@index([kjopId])` lagt til etter review.
- `src/app/krev-sesjon.ts`: ny `krevFullfortOppsett()`, flyttet ut av `(app)/layout.tsx`
  for gjenbruk fra `/registrer-kjop` (ren refaktorering).
- `src/app/registrer-kjop/{page,registrer-kjop-form,handlinger,dato-format}.tsx/.ts` (nye):
  selve skjermen og `lagreKjop()`-serverhandlingen. Server re-validerer alt (Trippel-Trumf
  mot faktisk dato, butikk mot `Butikk`-tabellen case-insensitivt etter review, kort mot
  faktiske `BrukerKort`).
- `src/app/components/poengfordeling.tsx` (ny): rad per kilde + sum, "ca." bare på
  Trumf-tallet når det faktisk er over 0.
- `src/app/(app)/page.tsx` (Hjem): «poeng nå» = startverdi + SUM(kortpoeng). Trumf ikke
  medregnet ennå (Epic 3s jobb). Ny "Registrer kjøp"-lenke.
- `src/app/(app)/kjop/page.tsx`: plassholder byttet med "Registrer kjøp"-lenke (selve
  kjøpslisten er Story 2.5).

**Review-triage (18 funn fra 3 gjennomganger):**
- **11 rettet:** manglende databaseindekser (brøt skjemaets eget mønster, migrering
  regenerert), case-sensitiv "Annen butikk"-matching (en bruker som skrev "kiwi" tapte
  Trumf-poeng stille), ingen lengdegrense på fritekst-butikknavn, ingen sperre mot
  fremtidsdaterte kjøp (i spenning med NFR-8), komma-desimal beløp ikke testet gjennom
  hele flyten, en uforklart "magisk" boolean, en feilmelding som pekte på feil felt, en
  duplisert regex, to helt nye testfiler (Hjem-aggregeringen og Poengfordeling-komponenten
  hadde null automatisert dekning), og "ca. 0 poeng" (antydet en ikke-eksisterende
  usikker bonus når Trumf-delen faktisk var nøyaktig null).
- **4 utsatt** (alle matcher allerede etablerte, aksepterte mønstre fra tidligere
  historier denne sesjonen — se `deferred-work.md`).
- **3 avvist** (en funksjonsønske utenfor frosset AC, og to påstander som viste seg å
  matche eksisterende, uendrede konvensjoner i resten av appen).

`npm run lint`/`tsc --noEmit` 0 feil, `npm test` 131/131 grønt (opp fra 124 ved første
runde).

**Egen Docker-verifisering (to runder, egne testbrukere, ikke bare implementererens):**
Rad 9 (1000 kr MENY Trippel-Trumf Mastercard → 150/405), rad 12 (12 345,67 kr SPAR
Mastercard → 1851/1666), rad 15 (5000 kr Gigaboks Amex → 1000/675) — alle stemte eksakt
mot databasen OG Hjems nye hovedtall (4 001 = 1000 startverdi + 150+1851+1000). Ugyldig
beløp avvist uten å lagre noe. En helt fri "Annen butikk"-tekst ("Min lokale kolonial")
ga riktig `satsId`/`trumfKronerOre: null`. Etter patch-runden: en fremtidsdatert handel
ble korrekt avvist, "kiwi" (liten bokstav) ble korrekt matchet som Trumf-butikk, og en
1-krone-handel traff nøyaktig `trumfStottet:true`+`trumfPoeng:0`-grensetilfellet
"ca. 0 poeng"-fiksen retter. All testdata ryddet opp igjen etter hver runde.

**Landet i 5 commits** på `claude/eager-carson-eldvjj`: e3e136f (skjema/migrering +
krevFullfortOppsett), 0c430ae (Registrer kjøp-skjema + handling), 73400cb
(Poengfordeling), 77b2a31 (Hjem/Kjøp-oppdatering), a1a7ec0 (spec til `done`,
triage-logg, sprint-status).

Spec-filens `status: 'done'`. `sprint-status.yaml` har
`2-4-registrere-kjøp-med-skjema-og-se-poengfordelingen` på `review` — denne historien
HAR et ekte brukervendt UI (`/registrer-kjop`-skjemaet, Poengfordelingen, Hjems nye
hovedtall), så den venter på Annelis egen nettleser-bekreftelse (ulikt Story 2.1-2.3 som
var rene databaselag).

### Åpne punkter
- Anneli bør selv bekrefte `/registrer-kjop` i en ekte nettleser: fylle ut skjemaet
  (inkl. butikkvalg/"Annen butikk", Trippel-Trumf-avkrysningen deaktivert på ikke-torsdag,
  ett-kort-visning hvis bare ett kort), lagre, se Poengfordelingen, og at Hjem viser det
  nye hovedtallet riktig — før `2-4-…` settes til `done` i `sprint-status.yaml`.
- `registrer-kjop-form.tsx` selv (feltfeil-visning, dato-/avkrysnings-interaktivitet) har
  ingen automatisert komponenttest — samme allerede aksepterte `@testing-library`-grense
  som alle tidligere UI-historier.
- Ikke pushet til GitHub ennå (venter på eksplisitt forespørsel, som alltid).

Speiles i `issues.md`.

## 2026-12-04 kl. 20:34 — Anneli Gausdal

### Oppgave
Anneli testet `/registrer-kjop` selv i nettleseren (kort, Trippel-Trumf, poeng på Hjem —
alt fungerer), og ba i samme slag om å se kjøpshistorikk direkte på samme side hun
registrerer kjøp, ikke bare på Kjøp-fanen (som Story 2.5 opprinnelig planlegger).

### Resultat
`2-4-registrere-kjøp-med-skjema-og-se-poengfordelingen` satt til `done` i
`sprint-status.yaml`. Ønsket om historikk på begge steder tatt med i Story 2.5s
spec (se egen loggfil for 2.5) — Anneli valgte "begge steder" (Kjøp-fanen OG
`/registrer-kjop`) da jeg spurte.

### Åpne punkter
Ingen nye utover det som allerede er dekket av Story 2.5.

Speiles i `issues.md`.
