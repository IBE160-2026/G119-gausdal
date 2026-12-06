# Prosessen fra idé til kode

Dette dokumentet gir en sensor en vei inn i hvordan appen ble planlagt og bygget, og
hvordan KI ble styrt gjennom hele prosessen. Se også [`../testplan.md`](../testplan.md)
(hva som er testet) og [`ki-feil-funnet-og-rettet.md`](ki-feil-funnet-og-rettet.md)
(konkrete eksempler på feil funnet og rettet).

## Planleggingsdokumentene, i rekkefølgen de ble laget (AR-12)

1. [`../product-brief.md`](../product-brief.md) — 2026-11-11/12. Idéen, problemet og
   hvem appen er for. Revidert etter tilbakemelding fra faglærer (2026-10-06).
2. [`../../_bmad-output/planning-artifacts/prds/prd-G119-gausdal-2026-11-12/prd.md`](../../_bmad-output/planning-artifacts/prds/prd-G119-gausdal-2026-11-12/prd.md)
   (+ [`addendum.md`](../../_bmad-output/planning-artifacts/prds/prd-G119-gausdal-2026-11-12/addendum.md)) —
   fullført 2026-11-17. 25 funksjonelle krav (FR), 9 ikke-funksjonelle krav (NFR), 5
   suksesskriterier (SK).
3. [`../../_bmad-output/planning-artifacts/ux-designs/ux-G119-gausdal-2026-11-24/DESIGN.md`](../../_bmad-output/planning-artifacts/ux-designs/ux-G119-gausdal-2026-11-24/DESIGN.md)
   + [`EXPERIENCE.md`](../../_bmad-output/planning-artifacts/ux-designs/ux-G119-gausdal-2026-11-24/EXPERIENCE.md) —
   2026-11-24, kl. 11:55. Design-tokens, skjermer, tilstander og brukerreiser for alle
   25 FR-er.
4. [`../../_bmad-output/planning-artifacts/architecture/architecture-G119-gausdal-2026-11-24/ARCHITECTURE-SPINE.md`](../../_bmad-output/planning-artifacts/architecture/architecture-G119-gausdal-2026-11-24/ARCHITECTURE-SPINE.md) —
   2026-11-24, kl. 12:42. 12 arkitekturbeslutninger (AD-1–12), se under for de
   viktigste med begrunnelse og alternativer.
5. [`../../_bmad-output/planning-artifacts/epics.md`](../../_bmad-output/planning-artifacts/epics.md) —
   2026-11-24, kl. 13:05. 7 epics, 31 historier med Gitt/Når/Så-akseptkriterier,
   koblet til FR-/NFR-/AR-ID-ene over.
6. [`../../_bmad-output/implementation-artifacts/`](../../_bmad-output/implementation-artifacts/) —
   fra 2026-11-25. Én spec per historie (Intent, grenser, kode-kart, oppgaver,
   **Review Triage Log** for funn fra kodegjennomgangen), skrevet og godkjent FØR
   implementering, à jour FØR commit.
7. [`../../.logs/`](../../.logs/) — sesjonslogger per bruker, én seksjon per
   arbeidsøkt: oppgave, plan, resultat, åpne punkter. Nummerert slik at nyeste alltid
   sorterer øverst.

## Viktige arkitekturvalg, begrunnelse og alternativer

Hele beslutningsloggen ligger i `ARCHITECTURE-SPINE.md` (AD-1–12) og dens egen
`.memlog.md`. De fire mest synlige valgene i koden:

| Valg | Alternativ vurdert | Hvorfor dette og ikke alternativet |
|---|---|---|
| **PostgreSQL med Prisma** (AD-3) | SQLite lokalt | SQLite er enklere å starte med, men gir en ANNEN databasetype lokalt enn i produksjon (Vercel + administrert Postgres, Story 5.6) — det øker risikoen for migrasjons-/kompatibilitetsoverraskelser rett før publisering. Samme databasetype hele veien var viktigere enn den marginale oppstartsfriksjonen `docker compose up` løser likevel. |
| **Ren kjerne i `src/domain/`** (AD-2) | Legge poengreglene rett i Server Actions/komponenter | Raskere å skrive først, men gjør reglene vanskelige å teste isolert, og risikerer at database-/klokke-/KI-avhengigheter sniker seg inn i selve beregningen over tid (umulig å oppdage ved lesing alene). Valgt en håndhevet grense (egen lint-regel som feiler bygget hvis `domain/` importerer fra `app/`/Prisma/`fetch`/klokken) i stedet for en konvensjon man må huske manuelt. |
| **Better Auth** (AD-8) | Auth.js (NextAuth) v5 | Auth.js v5 var fortsatt beta på beslutningstidspunktet (2026-11-24), og vedlikeholdet av det underliggende rammeverket hadde i praksis flyttet til Better Auth-teamet. Better Auth var den mer modne, aktivt vedlikeholdte løsningen for et NYTT Next.js 16-prosjekt startet nå, ikke et som allerede var bygget på Auth.js v4. |
| **Satser er data, ikke kode** (AD-4/SK-5) | Hardkode satsene (20/15/1/3/13,5 osv.) direkte i `domain/`-funksjonene | Enklere kode i utgangspunktet, men krever en kodeendring og ny utrulling hver gang en sats endres (de er uansett uverifiserte/`[VERIFISER]` i dag, se `docs/verifiseringsliste.md`) — eller enda verre, risikerer at en gammel, utdatert sats blir stående ubemerket. Satsene lagres i `Sats`-tabellen og sendes som argumenter til de rene funksjonene, som selv ikke kjenner noen konkrete tall. |

## Fra krav til kode: FR → historie → commit (kjernen, Epic 1–4)

Epic 1–4 er «kjernen» appen faktisk er bygget rundt (se `ARCHITECTURE-SPINE.md`s egen
`Capability → Architecture Map`). Epic 5 er dokumentasjon/publisering (denne mappen).
Epic 6 (fritekst med KI) og Epic 7 (varsler/tempo) er ikke bygget i v1 — markert
under, ikke oppfunnet.

| FR | Krav | Historie | Commit |
|---|---|---|---|
| FR-1 | Konto, innlogging, bytte passord | 1.3, 1.8 | `ea2cf69`, `d985c75` |
| FR-2 | Valg av kort | 1.4 | `6f53899` |
| FR-3 | Valg av mål | 1.5 | `2b6de41` |
| FR-4 | Startverdier | 1.5 | `2b6de41`, `45773ac` |
| FR-5 | Trumf koblet til EuroBonus | 1.4, 3.1 | `6f53899`, `f6a864a` |
| FR-6 | SAS eller SkyTeam | 1.4 | `6f53899` |
| FR-7 | Fritekst med KI | — | Ikke bygget (Epic 6) |
| FR-8 | Skjema for kjøp uten KI | 2.4 | `0c430ae` |
| FR-9 | KI-forslag og bekreftelse | — | Ikke bygget (Epic 6) |
| FR-10 | Rediger og slett kjøp | 2.6 | `411d076` |
| FR-11 | Kjøpsliste | 2.5 | `5271f15` |
| FR-12 | Trippel-Trumf-torsdag | 2.3, 2.4 | `de593cb`, `0c430ae` |
| FR-13 | Regelmotor kort | 2.2 | `e97e3b3` |
| FR-14 | Regelmotor Trumf | 2.3 | `de593cb` |
| FR-15 | Satser som data | 2.1 | `4935aed` |
| FR-16 | Poengfordeling per kilde | 2.4 | `73400cb` |
| FR-17 | Fremdriftsbar (overført/venter) | 3.1, 3.2 | `f6a864a`, `c0cd6eb` |
| FR-18 | Halvveis-varsel | — | Ikke bygget (Epic 7) |
| FR-19 | Companion Ticket | 1.6, + (delvis) | `850918c`, `a439957` — forbruk spores (startverdi + registrerte Amex-kjøp) mot 150k/300k kr, ingen utløpsdato/varsel-logikk |
| FR-20 | Fly Premium | 1.5, 1.6, + (delvis) | `d149403`, `827dfc7`, `a439957` — poeng spores (startverdi + registrerte Mastercard-kjøp) mot de fire nivåene, ingen varsel-logikk |
| FR-21 | Tempo og prognose | — | Ikke bygget (Epic 7) |
| FR-22 | Anbefaling før kjøp | 4.1, 4.2 | `da352bf`, `e9c7132` |
| FR-23 | Akseptanse (Amex/Mastercard) | 4.1, 4.2 | `da352bf`, `e9c7132` |
| FR-24 | Avveining mellom kort | — | Ikke bygget (kandidat til «Senere», Epic 7) |
| FR-25 | Anbefaling uten KI | 4.1 | `da352bf` |

Hver commit-melding nevner selv FR-/AD-/AR-ID-ene den dekker (AD-12) — `git log` er
derfor i seg selv en sporbar logg, ikke bare denne tabellen.

## Hvordan KI ble styrt

Hver historie (se `_bmad-output/implementation-artifacts/spec-*.md`) gikk gjennom
samme steg: spec skrevet og godkjent FØR kode, implementering (ofte av en separat
agent), uavhengig verifisering (lint/typecheck/tester + manuell Docker-sjekk) av meg
selv — ikke bare agentens egen rapport — og 1–3 parallelle, blinde kodegjennomganger
FØR commit. Funn ble selv verifisert mot koden og rutet til patch/utsatt/avvist med
begrunnelse, aldri bare akseptert på tro. Se
[`ki-feil-funnet-og-rettet.md`](ki-feil-funnet-og-rettet.md) for konkrete eksempler,
og hver spec-fils egen Review Triage Log for det fullstendige bildet.
