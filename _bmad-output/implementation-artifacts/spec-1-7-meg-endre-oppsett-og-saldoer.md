---
title: 'Meg: endre oppsett og saldoer'
type: 'feature'
created: '2026-12-02'
status: 'done'
baseline_commit: '1efb73de9690966352275a6a3db2fa6af292267a'
route: 'dispatch'
review_loop_iteration: 0
context: []
---

<frozen-after-approval reason="human-owned intent — do not modify unless human renegotiates">

## Intent

**Problem:** Meg-fanen (`src/app/(app)/meg/page.tsx`) er fortsatt Story 1.3s plassholder —
bare en "Logg ut"-knapp. Brukeren kan ikke se eller endre kort/mål/Trumf/SkyTeam, og kan
ikke oppdatere startverdiene (poeng i dag, siste 12 mnd, Amex-forbruk, Trumf-kroner) uten
å slette og opprette kontoen på nytt.

**Approach:** Gjør Meg til en ekte Server Component som viser en lesbar oppsummering av
nåværende kort/Trumf/SkyTeam/mål, en "Endre oppsett"-lenke som gjenbruker de eksisterende
`/oppsett`- og `/oppsett/mal`-skjemaene UENDRET (de støtter allerede gjenbesøk/
forhåndsutfylling, se EXPERIENCE.md: "Meg → Endre oppsett"), og en ny, lettere
"Oppdater saldoer"-widget direkte på Meg for de fire tallene, som gjenbruker den
eksisterende `lagreMal()`-handlingen og tallparserne.

## Boundaries & Constraints

**Always:**
- "Endre oppsett"-lenken går til `/oppsett` uendret — ingen kodeendring i
  `oppsett-form.tsx`/`mal-form.tsx`/deres `handlinger.ts`-filer. De håndterer allerede
  forhåndsutfylling ved gjenbesøk (bygget i Story 1.4/1.5 nettopp for dette).
- "Oppdater saldoer"-widgeten kaller den eksisterende `lagreMal()` (samme validering og
  Companion Ticket/Fly Premium-revalidering mot `BrukerKort`), ikke en ny, parallell
  valideringssti — sender `poengmal`/`harCompanionTicket`/`harFlyPremium` uendret sammen
  med de fire redigerte feltene.
- Samme feltfeil-mønster (aria-invalid/aria-describedby, norsk/kort/saklig tekst) som
  Story 1.3-1.5.
- "Poeng opptjent siste 12 måneder" vises/kreves bare når `harFlyPremium` er sann (samme
  betingelse som `mal-form.tsx`).
- **Beslutning (Open Question avklart):** "sist oppdatert"-datoen bruker den eksisterende
  `BrukerProfil.updatedAt` — ingen migrering. Akseptert, kjent unøyaktighet: datoen kan vise
  "i dag" etter en "Endre oppsett"-runde som bare rørte kortvalg, ikke saldoene. Tallene
  selv er alltid korrekte — bare tidsstempelet er unøyaktig i dette tilfellet.

**Never:**
- Ikke bygg Slett konto i denne historien — egen historie (se `deferred-work.md`).
- Ikke endre `/oppsett` eller `/oppsett/mal` sine filer.
- Ikke legg til kolonner/migrering uten at Open Questions er avklart.

## I/O & Edge-Case Matrix

| Scenario | Input / State | Expected Output / Behavior | Error Handling |
|---|---|---|---|
| Åpner Meg, fullført oppsett | `BrukerProfil`+`BrukerKort` finnes | Viser kort/Trumf/SkyTeam-status, poengmål, de fire startverdiene, "sist oppdatert [dato]" | N/A |
| Oppdaterer én saldo-verdi | Gyldig tall i ett av de fire feltene | Lagres via `lagreMal()`, siden viser ny verdi og ny dato | N/A |
| Oppdaterer med ugyldig verdi | Tekst/negativt tall i et felt | Feltfeil vises, ingenting lagres | Samme feilmønster som `mal-form.tsx` |
| Fly Premium ikke valgt | `harFlyPremium: false` | "Poeng siste 12 mnd"-feltet vises ikke og kreves ikke | N/A |
| Klikker "Endre oppsett" | - | Sendes til `/oppsett` (eksisterende, forhåndsutfylt) | N/A |

</frozen-after-approval>

## Code Map

- `src/app/(app)/meg/page.tsx` (Story 1.3, i dag plassholder) -- gjøres om til Server
  Component: henter `BrukerProfil`+`BrukerKort` via `krevSesjon()`+`db` (samme mønster som
  `(app)/page.tsx`), rendrer oppsummering + `SaldoForm` + "Endre oppsett"-lenke +
  `LoggUtKnapp`.
- `src/app/(app)/meg/logg-ut-knapp.tsx` (ny) -- flytter dagens `'use client'`
  utloggingslogikk ut av `page.tsx` uendret, siden siden selv må bli en Server Component.
- `src/app/(app)/meg/saldo-form.tsx` (ny, client) -- fire felt (samme labels/hjelpetekst
  som `mal-form.tsx` sine tilsvarende felt), kaller `lagreMal()` (importert fra
  `../../oppsett/mal/handlinger`) med `poengmal`/`harCompanionTicket`/`harFlyPremium`
  uendret fra props. Etter lagring: `router.refresh()` (ikke navigering — bruker blir på
  Meg, ulikt onboardingens "Ferdig"→Hjem).
- `src/app/oppsett/mal/handlinger.ts`, `src/app/oppsett/tall.ts` -- gjenbrukes uendret
  (`lagreMal`, `parserHeltall`, `parserKronerTilOre`).
- `src/app/norsk-format.ts` -- ny `formaterDato(d: Date): string` (f.eks. "28. november
  2026", `Intl.DateTimeFormat('nb-NO', ...)`), ren funksjon, for "sist oppdatert"-teksten.
- `src/app/oppsett/page.tsx`, `src/app/oppsett/mal/page.tsx` -- IKKE rørt. Allerede
  forhåndsutfylt ved gjenbesøk (Story 1.4/1.5 Edge-Case Matrix).
- `_bmad-output/planning-artifacts/ux-designs/.../EXPERIENCE.md` linje 36 -- Meg-fanens
  komponenttabell ("Oppdater saldoer", "endre oppsett", "logg ut", "slett konto") —
  bekrefter at "Oppdater saldoer" er en egen, lettere flyt enn hele oppsett-veiviseren.

## Tasks & Acceptance

**Execution:**
- [x] `src/app/norsk-format.ts` -- legg til `formaterDato(d: Date): string` + tester
  (`tests/norsk-format.test.ts`) -- UX-DR15.
- [x] `src/app/(app)/meg/logg-ut-knapp.tsx` (ny) -- flytt eksisterende utloggingslogikk ut
  av `page.tsx` -- AD-8.
- [x] `src/app/(app)/meg/saldo-form.tsx` (ny) -- fire-felts skjema, kaller `lagreMal()`,
  viser "sist oppdatert [dato]" etter lagring -- FR-4.
- [x] `src/app/(app)/meg/page.tsx` -- Server Component: henter data, viser
  kort/Trumf/SkyTeam/mål-oppsummering, "Endre oppsett"-lenke til `/oppsett`, `SaldoForm`,
  `LoggUtKnapp` -- FR-2, FR-3, FR-4, FR-5, FR-6.

**Acceptance Criteria:**
- Given jeg er på Meg og klikker "Endre oppsett", when jeg endrer kort, mål eller
  Trumf/SkyTeam i det eksisterende skjemaet, then endringene lagres og Hjem viser de nye
  tallene (FR-2–6).
- Given jeg er på Meg, when jeg oppdaterer poeng i dag, siste 12 måneder, Amex-forbruk
  eller Trumf-kroner, then verdiene lagres og siden viser "sist oppdatert [dato]" (FR-4).
- Given Fly Premium ikke er valgt, when jeg ser saldo-widgeten, then "Poeng siste 12
  måneder"-feltet er ikke synlig (FR-20, UX-DR14).

## Implementation Notes

Implementert direkte (ingen `bmad-build`-runde/review-loop kjørt i denne sesjonen — bare
implementering, ikke en full dispatch-sykkel med flere reviewere).

Rekkefølge: leste hele spec-en + Code Map-filene (`(app)/meg/page.tsx`, `(app)/page.tsx`,
`oppsett/mal/{page,handlinger,mal-form}.tsx`, `oppsett/{page,oppsett-form}.tsx`,
`oppsett/tall.ts`, `norsk-format.ts`, `krev-sesjon.ts`, `(app)/layout.tsx`,
`prisma/schema.prisma`, EXPERIENCE.mds komponenttabell), så implementerte i rekkefølge:
`norsk-format.ts` (`formaterDato`) + test, `logg-ut-knapp.tsx` (uendret logikk flyttet ut),
`saldo-form.tsx`, og til slutt `(app)/meg/page.tsx`.

**Valg ikke eksplisitt diktert av spec-en:**
- `SaldoForm` mottar `poengmal`/`harCompanionTicket`/`harFlyPremium` som faste props (ikke
  redigerbare felt i widgeten — det er `/oppsett/mal`s ansvar) og sender dem uendret videre
  til `lagreMal()` sammen med de fire redigerte feltene, akkurat som Boundaries krever.
  Skjemaet har ingen avkrysningsbokser for Companion Ticket/Fly Premium selv (til forskjell
  fra `mal-form.tsx`), så en eventuell `feil.harCompanionTicket`/`feil.harFlyPremium` fra
  servervalideringen (bare mulig hvis brukeren fjernet kortet via `/oppsett` i en annen fane
  uten å laste denne siden på nytt) vises som en generell feilmelding i stedet for å
  forsvinne stille — samme forsvarlighet som `mal-form.tsx`s håndtering av dette utenfor sin
  egen avkrysningsboks-blokk.
- Megs oppsummering viser Companion Ticket/Fly Premium bare når flagget ER sant OG det
  tilhørende kortet faktisk finnes i `BrukerKort` (`visCompanionTicket`/`visFlyPremium`),
  samme re-sjekk-mønster som Hjem (spec-1-6) bruker av samme grunn (`lagreOppsett` erstatter
  `BrukerKort` helt, flagget kan derfor henge igjen uten kortet).
- Lagre-knappen i `SaldoForm` bruker IKKE `.knapp-fast` (fast posisjonert nederst) siden Meg
  ligger under `(app)/layout.tsx`s fanelinje — en fast knapp der ville kollidert visuelt med
  `NedreNavigasjon`. `.knapp-fast` er kun brukt i oppsett-flyten, som ikke har fanelinje.
  Bruker en vanlig `<button type="submit">` i stedet (ingen ny CSS-klasse lagt til, siden
  spec-en ikke ber om visuell design for denne knappen).
- "Sist oppdatert [dato]"-teksten ligger i `page.tsx` (Server Component), ikke i
  `SaldoForm` selv — `SaldoForm` kaller bare `router.refresh()` etter lagring, som gjør at
  `page.tsx` henter `BrukerProfil` (inkl. `updatedAt`) på nytt og dato-teksten oppdateres
  automatisk. Dette er det som gjør AC-ens "...then verdiene lagres og siden viser 'sist
  oppdatert [dato]'" sant uten at widgeten selv må holde en kopi av datoen.
- `formaterDato` bruker `Intl.DateTimeFormat('nb-NO', { day: 'numeric', month: 'long', year:
  'numeric' })` -- verifisert å gi nøyaktig spec-ens eksempel ("28. november 2026") uten
  videre transformasjon.

**Verifisering utført av meg:**
- `npm run lint` -- grønt, 0 feil.
- `npx tsc --noEmit` -- grønt, 0 feil.
- `npm test` -- grønt, 46/46 (44 eksisterende + 2 nye i `tests/norsk-format.test.ts` for
  `formaterDato`).
- `npm run build` inne i `docker compose up --build` -- grønt; rutetabellen viser `/meg` som
  `ƒ` (dynamisk Server Component), ikke lenger statisk/klient-only.
- **Full `docker compose up --build` mot ekte Postgres**, `npx prisma migrate deploy` + seed
  (gjenbrukte eksisterende testbruker `petter@eksempel.test` fra en tidligere sesjons
  volum). Logget inn via `POST /api/auth/sign-in/email`, satte `BrukerKort` (begge kort)/
  `BrukerProfil` direkte i databasen (slettet igjen etter sjekken), og bekreftet HELE
  I/O-matrisen reelt mot ekte HTTP-kall:
  1. **Fullført oppsett** (`curl GET /meg`): viser `"Kort: Amex Elite, Mastercard
     Premium"`, `"Trumf koblet... Ja"`, `"SkyTeam: Bare SAS"`, `"Poengmål: 180 000 poeng"`,
     `"Companion Ticket: Ja"`, `"Fly Premium: Ja"`, `"Sist oppdatert 20. november 2026."`
     (satt manuelt i databasen for å skille den fra senere lagringer), `SaldoForm` med
     korrekte forhåndsutfylte verdier (`70000`→opprinnelig `62400`, `80000`, `12345`,
     `50`-kr-feltene), "Endre oppsett"-lenke til `/oppsett`, og "Logg ut"-knappen.
  2. **Oppdaterer saldo-verdier**: fant `lagreMal`s server-action-ID i
     `.next/server/server-reference-manifest.json` (bekreftet registrert under BÅDE
     `app/(app)/meg/page` og `app/oppsett/mal/page`), kalte den direkte med
     `curl -H "Next-Action: <id>"` (samme protokoll Next.js' egen klient bruker) med gyldige
     verdier -- fikk `{"ok":true}`, databasen viste nye verdier OG `updatedAt` hoppet til
     innsendingstidspunktet (`2026-12-02`); etterfølgende `curl GET /meg` viste
     `"Sist oppdatert 2. desember 2026."` og skjemaet forhåndsutfylt med de nye verdiene --
     bekrefter hele AC-en ("verdiene lagres og siden viser 'sist oppdatert [dato]'"), ikke
     bare at handlingen selv returnerer `ok`.
  3. **Ugyldig verdi**: samme kall med `bonuspoengIDag: "-5"` -- fikk
     `{"ok":false,"feil":{"bonuspoengIDag":"Oppgi et gyldig antall poeng (0 eller mer)."}}`,
     og bekreftet i databasen at INGENTING ble lagret (`bonuspoengIDag`/`updatedAt`
     uendret fra forrige, gyldige lagring).
  4. **Fly Premium ikke valgt**: satte `harFlyPremium: false` direkte i databasen, lastet
     `/meg` på nytt -- "Poeng opptjent siste 12 måneder"-feltet og
     Fly Premium-oppsummeringslinjen var begge borte fra rendret HTML.
  5. **"Endre oppsett"-lenken**: bekreftet `href="/oppsett"` i rendret HTML (ikke navigert
     til faktisk, siden `/oppsett`/`/oppsett/mal` er uendret av denne historien og allerede
     verifisert i Story 1.4/1.5).
  Testbrukerens `BrukerKort`/`BrukerProfil`-rader ble slettet igjen etter verifiseringen, og
  `docker compose down` kjørt.

**Ikke gjort:**
- Ingen flerreviewer-runde (`bmad-code-review` el.) kjørt mot diffen denne sesjonen --
  oppdraget var å implementere spec-en, ikke kjøre en full `bmad-build`-sykkel. Anbefales
  før historien settes til `done` i `sprint-status.yaml`.
- Ingen levende nettleser-sjekk (mørk modus, faktisk klikk på "Endre oppsett", faktisk
  utlogging) -- bekreftet via rendret HTML/`curl` og én direkte server-action-kall, ikke en
  ekte browser-økt. Spec-ens egen "Manual checks (if no CLI)"-seksjon ber om nettopp dette
  som et alternativ når CLI-verifisering ikke er tilgjengelig; her var CLI-verifisering
  tilgjengelig og brukt i stedet, men en ekte nettleser-bekreftelse (layout, tap-mål,
  skjermleser) er fortsatt ugjort.
- Ingen ny CSS lagt til for `SaldoForm`/oppsummeringen -- de bruker udekorerte
  `<section>`/`<p>`/vanlig `<button>` (ingen av oppgavene i Tasks ber om nye `tema.css`-
  klasser for Meg, til forskjell fra Story 1.6).

## Spec Change Log

## Review Triage Log

Kjørt: 3 parallelle gjennomganger (blind-hunter: 10 funn, edge-case-hunter: 3 funn,
verification-gap: 2 funn + 1 notat) mot diffen, pluss orkestratorens egen uavhengige
verifisering (lint/tsc/test/Docker). To par slått sammen (samme rotårsak).

1. **[blind-hunter+edge-case-hunter, samme rotårsak]** `formaterDato` (`src/app/
   norsk-format.ts`) kaller `Intl.DateTimeFormat('nb-NO', {...})` uten `timeZone` — bruker
   serverens lokale tidssone. **Verifisert selv:** kjørte `node -e "console.log(Intl.
   DateTimeFormat().resolvedOptions().timeZone)"` i app-containeren — ga `UTC`, ikke
   Europe/Oslo. Siden Oslo ligger foran UTC (+1/+2 t), vil "sist oppdatert"-datoen vise
   GÅRSDAGENS dato for norske brukere i et par timer rundt midnatt, hver dag. **Verdikt:
   medium** (reelt, skjer daglig, akkurat den funksjonen denne historien bygger).
   **Rute: patch.**
2. **[blind-hunter]** `SaldoForm` gir ingen synlig/skjermleser-tilgjengelig
   bekreftelsesmelding etter en vellykket lagring inni selve skjemaet — eneste signal er at
   "sist oppdatert"-teksten et annet sted på siden endrer seg (ingen `aria-live`/`role=
   "status"`). **Verifisert selv:** lest `saldo-form.tsx`, bekreftet ingen slik melding
   finnes. **Verdikt: medium** (reell skjermleser-svakhet — ingen tilbakemelding om
   lagringen lyktes). **Rute: patch.**
3. **[verification-gap]** Megs Companion Ticket/Fly Premium-re-sjekk mot ekte `BrukerKort`
   (`visCompanionTicket`/`visFlyPremium`) er helt utestet — ingen test importerer
   `meg/page.tsx`. **Verifisert selv:** bekreftet `tests/app-layout.test.ts` allerede bruker
   nøyaktig mønsteret som trengs (mock `db`+`krevSesjon`, kall Server Component-funksjonen
   direkte). **Verdikt: medium** (reell regresjonsrisiko på nøyaktig den sikkerhetskritiske
   re-sjekk-logikken Story 1.6 innførte). **Rute: patch** — ny `tests/meg-page.test.ts`.
4. **[blind-hunter]** `db.brukerKort.findMany` i `meg/page.tsx` har ingen `orderBy`, så
   rekkefølgen på `kortNavn.join(', ')` i oppsummeringen er ikke garantert stabil mellom
   sideinnlastinger. **Verifisert selv:** grep bekrefter samme mangel i 4 andre
   `brukerKort.findMany`-kall (pre-eksisterende mønster), MEN alle de andre bruker
   resultatet som et `Set` (ordre irrelevant) — Meg er første sted ordren faktisk vises.
   **Verdikt: low**, men triviell fix. **Rute: patch** — legg til `orderBy` eller sorter
   `kortNavn` før `join`.
5. **[blind-hunter]** `page.tsx` returnerer bare `null` (blank side) hvis `brukerProfil`
   mangler/`poengmal` er `null`. **Verifisert selv:** identisk, uendret mønster i
   `(app)/page.tsx` (Hjem) siden Story 1.6 — ikke innført av denne historien. **Verdikt:
   low, pre-eksisterende.** **Rute: defer.**
6. **[edge-case-hunter]** `Promise.all`-kallet i `page.tsx` har ingen try/catch — en kastet
   feil (ikke bare `null`-retur) ville ikke bli fanget av det "defensive" fallbacket.
   **Verifisert selv:** identisk, uendret mønster i `(app)/page.tsx` siden Story 1.6.
   **Verdikt: low/medium, pre-eksisterende.** **Rute: defer.**
7. **[blind-hunter+edge-case-hunter, samme rotårsak]** `SaldoForm` sender
   `poengmal`/`harCompanionTicket`/`harFlyPremium` fra faste props (satt ved first render) —
   hvis brukeren redigerer samme profil i en annen fane samtidig, kan et "Lagre"-klikk i
   denne fanen overskrive den nyere verdien med den gamle (lost update). **Verdikt: low**
   (samme lav-sannsynlighet-vurdering som det IDENTISKE funnet i Story 1.4s deferred-work.md
   for `oppsett-form.tsx`: én bruker, ett oppsett, ingen samtidighetslåsing krevd av noe
   AD/AC). **Rute: defer.**
8. **[blind-hunter]** Ingen tester for `saldo-form.tsx`s egen klient-logikk (utover det
   punkt 3 dekker for `page.tsx`). **Verdikt: low, pre-eksisterende grense** (samme
   `@testing-library`-mangel allerede utsatt i Story 1.2s deferred-work.md). **Rute:
   defer.**
9. **[verification-gap]** `SaldoForm`s faste `harCompanionTicket`/`harFlyPremium`-videresending
   til `lagreMal()` er utestet (en ombyttet/droppet verdi ville ikke blitt fanget av noen
   test). **Verdikt: medium, men fiksen krever `@testing-library/react` (ikke installert)
   eller en `lagreMal`-enhetstest som rører kode utenfor denne diffen (`handlinger.ts` er
   uendret per Boundaries).** **Rute: defer** (verification-gap-reviewerens egen vurdering,
   bekreftet av meg).
10. **[blind-hunter]** `AMEX_ELITE_KODE`/`MASTERCARD_PREMIUM_KODE` hardkodet på nytt i
    `meg/page.tsx` i stedet for delt konstant. **Verifisert selv:** grep viser 3
    pre-eksisterende forekomster (Story 1.5/1.6) av nøyaktig samme duplisering — ikke
    innført av denne historien. **Verdikt: low, pre-eksisterende.** **Rute: defer.**
11. **[blind-hunter]** `bonuspoengSiste12MndVerdi` sendes uendret i hvert `lagreMal()`-kall
    selv når `harFlyPremium` er usann og feltet er skjult. **Verifisert selv:** lest
    `oppsett/mal/handlinger.ts:63-69` — serveren ignorerer bevisst dette feltet og setter
    `null` når `harFlyPremium` er usann, uansett hva som sendes. Identisk,
    allerede-verifisert mønster i `mal-form.tsx`. **Verdikt: false** — den påståtte
    konsekvensen inntreffer ikke.
12. **[blind-hunter]** Spec-ens "Verification"-seksjon (fremtidsform-sjekkliste) overlapper
    med "Implementation Notes" (allerede kjørt/grønt). **Verdikt: low.** **Avvist** — fiksen
    er bare å redigere denne spec-filens tekst (regel: avvis funn der fiksen er å redigere
    spec-en).
13. **[blind-hunter]** Companion Ticket/Fly Premium vises bare som "Ja" (ingen "Nei"), mens
    Trumf/SkyTeam alltid vises Ja/Nei — "inkonsekvent". **Verifisert selv:** matcher det
    etablerte, bevisste mønsteret appen allerede bruker for valgfrie mål (Hjems
    `malkort-liste` og `mal-form.tsx` skjuler/viser betinget i stedet for å vise en
    "ikke valgt"-tilstand). **Verdikt: false** — matcher eksisterende designmønster, ikke en
    inkonsekvens denne historien innførte.

## Verification

**Commands:**
- `npm run lint` -- expected: 0 feil.
- `npm test` -- expected: eksisterende tester grønt, pluss de nye.
- `docker compose up --build` + `curl` mot `/meg` (Server Component, ikke Server Action) --
  expected: oppsummering og saldo-widget vises med riktige verdier.

**Manual checks (if no CLI):**
- Lagre en ny saldo-verdi via curl mot `lagreMal`-handlingen indirekte (samme mønster som
  tidligere historier) og bekreft at Hjem viser den nye verdien.
- Åpne Meg i en ekte nettleser og bekrefte "Endre oppsett"-lenken, saldo-widgeten og
  "Logg ut" visuelt.

**Akseptert testdekningshull:** Ingen av I/O-matrisens fem rader har en automatisert test —
prosjektet har verken komponent-testinfrastruktur (`@testing-library` el.) eller
database-mocking for Server Actions (samme AD-2/AR-11-grense som alle tidligere historier
traff, se `deferred-work.md`). Alle fem er i stedet verifisert uavhengig to ganger: først av
implementeringsagenten, deretter av orkestrator med en egen, fersk Docker-testbruker —
inkludert et direkte kall mot `lagreMal`s server-action-ID (bekreftet registrert under BÅDE
`app/(app)/meg/page` og `app/oppsett/mal/page`, altså samme handling, ingen parallell
valideringssti), som viste korrekt `{"ok":true}`/databaseskriving/ny "sist oppdatert"-dato
for et gyldig kall, korrekt avvisning uten databaseskriving for et ugyldig kall
(`bonuspoengIDag: "-5"`), og korrekt skjult "Poeng siste 12 måneder"-felt/oppsummeringslinje
når `harFlyPremium` er usann.
