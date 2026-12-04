---
title: 'Se kjøpslisten'
type: 'feature'
created: '2026-12-04'
status: 'done'
baseline_commit: '93b7fffcfcbab2eebde82e024ccdff76ded4a73f'
route: 'dispatch'
review_loop_iteration: 0
context: []
---

<frozen-after-approval reason="human-owned intent — do not modify unless human renegotiates">

## Intent

**Problem:** Registrerte kjøp (Story 2.4) er usynlige etter lagring -- ingen liste finnes
noe sted. Anneli ba eksplisitt (2026-12-04) om å se historikken BÅDE på Kjøp-fanen (som
planlagt) OG direkte på `/registrer-kjop` rett etter at hun har lagret et kjøp.

**Approach:** Ny delt komponent `Kjopsrad` (butikk+dato, beløp+kort, poeng til høyre --
"ca." bare når Trumf-delen av poengsummen er over 0, samme filosofi som
`Poengfordeling` fra Story 2.4). Kjøp-fanen (`(app)/kjop/page.tsx`) viser alle brukerens
kjøp, nyeste kjøpsdato først, eller en tom tilstand med «Registrer første kjøp» som
primærknapp hvis ingen kjøp finnes. `/registrer-kjop` får en "Nylige kjøp"-seksjon med de
5 nyeste (gjenbruker samme `Kjopsrad`), utelatt helt når det ikke finnes noen.

## Boundaries & Constraints

**Always:**
- Sortering: `kjopsdato` DESC, `createdAt` DESC som fallback for likt datert kjøp
  ("sist-først" = nyeste kjøpsDATO, ikke registreringstidspunkt).
- Poeng til høyre i `Kjopsrad` er SUMMEN (kort+Trumf) for det kjøpet, hentet fra
  allerede lagrede `Poengtransaksjon`-rader (AR-6: aldri en ny beregning). "ca." vises
  bare når Trumf-delen av summen er over 0 -- identisk regel som `Poengfordeling.tsx`s
  "ca. 0 poeng"-fiks fra Story 2.4-reviewen.
- Spørringer filtreres alltid på innlogget bruker (`brukerId`) -- NFR-9/AR-8, samme
  mønster som alle tidligere historier.
- Ingen kjøpsrad er trykkbar/en lenke -- Kjøp-detalj (rediger/slett) er Story 2.6s
  ansvar, ikke bygget her.

**Never:**
- Ikke bygg rediger/slett av et kjøp -- Story 2.6.
- Ikke bygg paginering -- v1 viser alle kjøp på Kjøp-fanen uavkortet.
- Ikke dupliser "Registrer kjøp"-lenken når den tomme tilstanden vises -- tom tilstand
  har sin EGEN primærknapp («Registrer første kjøp»), ikke begge.

## I/O & Edge-Case Matrix

| Scenario | Input / State | Expected Output / Behavior | Error Handling |
|---|---|---|---|
| Bruker har registrerte kjøp | 3 kjøp, ulike datoer | Kjøp-fanen viser alle 3, nyeste dato først, butikk/dato/beløp/kort/poeng per rad | N/A |
| Ingen kjøp registrert | 0 kjøp | Tom tilstand med knappen «Registrer første kjøp» (lenke til `/registrer-kjop`) | N/A |
| Kjøp med Trumf-poeng > 0 | Et KIWI-kjøp | Radens poeng-tall har "ca." foran | N/A |
| Kjøp uten Trumf (butikk utenfor de ni) | Et "Rema 1000"-kjøp | Radens poeng-tall er eksakt, ingen "ca." | N/A |
| To brukere med kjøp | Bruker A og B har hver sine kjøp | Hver bruker ser bare sine egne kjøp på Kjøp-fanen | N/A |
| `/registrer-kjop` med >5 kjøp | 7 kjøp registrert | "Nylige kjøp" viser bare de 5 nyeste | N/A |
| `/registrer-kjop` med 0 kjøp | Ingen kjøp ennå | "Nylige kjøp"-seksjonen vises ikke | N/A |

</frozen-after-approval>

## Code Map

- `src/app/components/kjopsrad.tsx` (ny) -- `Kjopsrad`: butikk+dato (`body`/`meta`),
  beløp+kort (`meta`), poeng til høyre ("ca." når `visCa`) -- DESIGN.mds "Kjøpsrad",
  UX-DR10/UX-DR14. Tar ferdig-utregnede props (ingen DB/domain-logikk selv).
- `src/app/(app)/kjop/page.tsx` -- full omskriving: henter `db.kjop.findMany({ where:
  { brukerId }, include: { poengtransaksjoner: true, kort: true }, orderBy: [{
  kjopsdato: 'desc' }, { createdAt: 'desc' }] })`, regner total/`visCa` per rad (summer
  `poengtransaksjoner` på `kilde`), rendrer liste av `Kjopsrad` ELLER tom tilstand
  (FR-11, UX-DR10, UX-DR12, NFR-9/AR-8).
- `src/app/registrer-kjop/page.tsx` -- legg til samme `db.kjop.findMany`-spørring
  (`take: 5`), ny "Nylige kjøp"-seksjon med `Kjopsrad`-liste, utelatt når tom (Annelis
  2026-12-04-ønske).
- `src/app/norsk-format.ts` -- gjenbruk `formaterTall` og `formaterDato` (Story 1.7/1.8)
  uendret for `Kjopsrad`s dato -- ingen ny, kortere datoformatter nå (minst footprint;
  kan revurderes senere hvis radene virker visuelt tunge med fullt månedsnavn).
- `src/app/tema.css` -- ny `.kjopsrad*`-klasser (DESIGN.mds Kjøpsrad-oppskrift) + en
  tom-tilstand-klasse for Kjøp-fanen.

## Tasks & Acceptance

**Execution:**
- [x] `src/app/components/kjopsrad.tsx` (ny) -- FR-11, UX-DR10, UX-DR14.
- [x] `src/app/(app)/kjop/page.tsx` -- full liste + tom tilstand -- FR-11, UX-DR10,
  UX-DR12, NFR-9/AR-8.
- [x] `src/app/registrer-kjop/page.tsx` -- "Nylige kjøp"-seksjon (5 nyeste).
- [x] `src/app/tema.css` -- `.kjopsrad*` + tom-tilstand.

**Acceptance Criteria:**
- Given jeg har registrert kjøp, when jeg åpner Kjøp, then jeg ser kjøpene nyeste
  kjøpsdato først, med butikk/dato/beløp/kort/poeng, og estimerte poengtall har "ca."
  (FR-11, UX-DR10, UX-DR14).
- Given jeg ikke har registrert kjøp, when jeg åpner Kjøp, then jeg ser en tom tilstand
  med «Registrer første kjøp» (UX-DR12).
- Given to brukere med kjøp, when jeg er innlogget, then jeg ser bare mine egne kjøp
  (NFR-9, AR-8).
- Given jeg har mer enn 5 kjøp, when jeg åpner `/registrer-kjop`, then "Nylige kjøp"
  viser bare de 5 nyeste.

## Review Triage Log

Kjørt: 3 parallelle gjennomganger (blind-hunter: 7 funn, edge-case-hunter: 2 funn,
verification-gap: 1 funn) mot diffen, pluss orkestratorens egen uavhengige verifisering
(lint/tsc/142 tester + grundig Docker-runde med 3 testbrukere, se forrige Verification-
notat) før review.

1. **[verification-gap, viktigst]** "Nylige kjøp" oppdaterte seg ALDRI med det nettopp
   lagrede kjøpet — `handleSubmit`s suksess-grein kalte bare `setPoengfordeling(...)`,
   ingen `router.refresh()`, mens den eneste `router.refresh()`-en lå inni "Ferdig"-
   knappen (som ALLEREDE navigerer bort fra siden). Det betyr nøyaktig den funksjonen
   Anneli ba om 2026-12-04 ikke virket i det ene øyeblikket den er ment for. **Verifisert
   selv:** leste `registrer-kjop-form.tsx` på nytt og bekreftet nøyaktig dette.
   **Verdikt: high.** **Rute: patch** — lagt til `router.refresh()` rett etter
   `setPoengfordeling(...)`, i tillegg til (ikke i stedet for) den eksisterende i
   "Ferdig"-knappen.
2. **[blind-hunter]** "Registrer første kjøp" i tom tilstand brukte `.knapp-sekundaer`,
   mens spec-ens egen Intent eksplisitt sier "som primærknapp" (DESIGN.md: "fylt aksent,
   full bredde"). **Verdikt: medium** (reelt avvik fra frosset intent). **Rute: patch** —
   MEN ikke ved å gjenbruke `.knapp-fast` direkte (den er fast posisjonert og ville
   kollidert med fanelinjen som alltid ligger under Kjøp-fanen, til forskjell fra
   `/oppsett`/`/registrer-kjop` som ikke har fanelinje) — en ny `.knapp-primaer-innlinje`
   lagt til i stedet (samme fylling som `.knapp-fast`, ikke fast posisjonert).
3. **[blind-hunter]** Ingen semantisk liste-markup (`<ul>/<li>`) for radene — skjermlesere
   kunne ikke annonsere antall/posisjon. **Verdikt: low, triviell.** **Rute: patch.**
4. **[blind-hunter]** `aria-label` på "Nylige kjøp"-seksjonen dupliserte den synlige
   `<h2>`-teksten i stedet for `aria-labelledby`. **Verdikt: low, triviell.** **Rute:
   patch.**
5. **[blind-hunter]** `beregnKjopsradPoeng` duplisert i to filer. **Verdikt: ingen
   handling** — dette var MIN EGEN, eksplisitte, allerede dokumenterte avgrensning i
   spec-ens Code Map ("duplisert med vilje... siden spec-2-5s Code Map avgrenser denne
   historien til disse fire filene"), ikke et nytt funn å triagere.
6. **[blind-hunter+edge-case-hunter, samme rotårsak]** `formaterBelop` har ingen vakt mot
   negativt `belopOre`. **Verdikt: false/ikke-oppnåelig** — `parserKronerTilOre` (den
   ENESTE skrive-veien til `Kjop.belopOre`) avviser allerede negative tall ved lagring.
   **Avvist.**
7. **[blind-hunter]** Ingen test for at "5 nyeste"-grensen faktisk kutter ved 5 på
   komponent-nivå. **Verdikt: false** — `take: 5` er en DATABASE-spørring (Prisma), ikke
   noe komponenten selv gjør; dette er allerede dekket av spørrings-argument-testen +
   min egen Docker-verifisering (7 kjøp, bekreftet nøyaktig 5 vist). Ikke meningsfullt
   testbart på komponent-nivå gitt den etablerte mock-grensen i denne kodebasen.
   **Avvist.**
8. **[blind-hunter]** Ingen test for at radene bevarer rekkefølgen fra arrayet de får.
   **Verdikt: low, reelt testbart.** **Rute: patch** — nye tester lagt til i begge
   side-testfilene.
9. **[edge-case-hunter]** `orderBy` manglet en siste tiebreaker (`id`) for helt like
   `kjopsdato`+`createdAt`. **Verdikt: low, triviell.** **Rute: patch** — `{ id: 'desc'
   }` lagt til i begge spørringene.

## Implementation Notes

## Spec Change Log

## Review Triage Log

## Verification

**Commands:**
- `npm run lint` -- 0 feil.
- `npx tsc --noEmit` -- 0 feil.
- `npm test` -- eksisterende tester grønt, pluss nye.
- `docker compose up --build` + to testbrukere med egne kjøp: bekreft sortering,
  "ca."-regelen, tom tilstand, 5-nyeste-grensen på `/registrer-kjop`, og at bruker A ikke
  ser bruker Bs kjøp.

**Manual checks (if no CLI):**
- Åpne Kjøp-fanen og `/registrer-kjop` i nettleser med og uten registrerte kjøp.

**Utført av orkestrator (implementeringsagenten rakk ikke kjøre Docker denne gangen):**
`npm run lint`/`tsc --noEmit` 0 feil, `npm test` 142/142 grønt. Full `docker compose up
--build` med TRE ferske testbrukere: bruker A fikk 7 KIWI-kjøp på syv ulike datoer
(20.-26. november), bruker B fikk ett "Rema 1000"-kjøp (utenfor de ni), bruker C fikk
ingen kjøp. Alle 7 radene i I/O-matrisen bekreftet direkte:
- Kjøp-fanen (bruker A): alle 7 rader, sortert 26. november først til 20. november sist.
- `/registrer-kjop` (bruker A): "Nylige kjøp" viser nøyaktig de 5 nyeste (26.-22.
  november), de to eldste er korrekt utelatt.
- Bruker B ser bare sitt eget "Rema 1000"-kjøp (100 poeng, ingen "ca.") -- null treff på
  "KIWI" (bruker As butikk) i bruker Bs HTML.
- Bruker C (ingen kjøp): Kjøp-fanen viser tom tilstand med nøyaktig én
  "Registrer første kjøp"-lenke; `/registrer-kjop` har ingen "Nylige kjøp"-seksjon.
Alle testbrukere/-rader slettet igjen, `docker compose down` kjørt (uten `-v`).

**Etter patch-runden:** `npm run lint`/`tsc --noEmit` 0 feil, `npm test` 144/144 grønt
(opp fra 142). Fersk Docker-runde med en ny testbruker: registrerte et kjøp via
`lagreKjop`, hentet `/registrer-kjop` på nytt umiddelbart etter (det samme `router.
refresh()` nå trigger klientside) -- det nye kjøpet var der, med korrekt `<ul><li>`-
markup. Bekreftet `id="nylige-kjop-tittel"` + `aria-labelledby="nylige-kjop-tittel"`
(ikke lenger duplisert `aria-label`), og at tom tilstand nå bruker
`class="knapp-primaer-innlinje"`. Selve "oppdateres uten å navigere bort"-opplevelsen er
en klientside-mekanisme (`router.refresh()`) som ikke kan bevises fullt ut med `curl` --
Annelis egen nettleser-bekreftelse er den beste sjekken for akkurat denne biten.
