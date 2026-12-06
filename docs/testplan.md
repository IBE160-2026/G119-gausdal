# Testplan og kvalitetssikring

Dette dokumentet beskriver hva som er testet i G119-gausdal, hvordan testene kjøres,
og resultatet av dem. Se også [`prosess/README.md`](prosess/README.md) for prosessen
testingen er en del av, og [`prosess/ki-feil-funnet-og-rettet.md`](prosess/ki-feil-funnet-og-rettet.md)
for konkrete eksempler på feil i KI-generert kode som ble funnet og rettet.

## Automatiserte tester

Kjøres med:

```sh
npm install
npm test
```

Vitest, uten database/nettverk/nøkler (AD-11) — kjører likt lokalt og i CI. Status
per 2026-12-05: **246 tester, 27 filer, alle grønt.**

| Område | Filer | Dekker |
|---|---|---|
| Regelmotor (`src/domain/`) | `tests/domain/kortpoeng.test.ts`, `trumf.test.ts`, `anbefaling.test.ts`, `fly-premium.test.ts`, `hello.test.ts` | Kortpoeng- og Trumf-formlene mot alle 15 radene i `docs/vedlegg-satser.md`, overført/ventende-skillet (grensetilfellene 0/199,99/200/400 Trumf-kroner), anbefalingsmotorens kort-rangering og akseptanse-regel, Fly Premium-nivåene. Ingen database/klokke/nettverk (AR-2/AD-2, håndhevet av en egen lint-regel). |
| Sesjon/tilgang | `tests/krev-sesjon.test.ts`, `app-layout.test.ts` | Innlogging kreves, fail-closed ved DB-feil, riktig omdirigering til `/oppsett`/`/oppsett/mal` når oppsettet ikke er fullført. |
| Server-handlinger | `tests/registrer-kjop-handlinger.test.ts`, `kjop-id-handlinger.test.ts` | Validering (ugyldig beløp, tom butikk, ugyldig kort/dato), Trippel-Trumf-revalidering, eierskaps-sjekk ved redigering/sletting (en bruker kan ikke endre en annens kjøp), at aktiv sats slås opp på nytt ved redigering. |
| Sider (Server Components) | `tests/hjem-page.test.ts`, `kjop-page.test.ts`, `kjop-id-page.test.ts`, `registrer-kjop-page.test.ts`, `for-kjop-page.test.ts`, `meg-page.test.ts` | Riktig aggregering/filtrering per bruker (NFR-9/AR-8), riktig sortering, tomme tilstander, at riktige props sendes videre til komponentene. |
| Komponenter (presentasjon) | `tests/poengfordeling.test.ts`, `kjopsrad.test.ts`, `fremdriftsbar.test.ts`, `hovedtallkort.test.ts`, `bekreftelsesark.test.ts`, `anbefalingskort.test.ts` | Rendret HTML (`renderToStaticMarkup`) for "ca."-regelen, "Anbefalt"-merkelapp, forklaringstekster, skjermleser-`aria-label`. |
| Formatering | `tests/norsk-format.test.ts`, `tall.test.ts`, `valider-kort.test.ts` | Norsk tall-/datoformat, kroner/øre-parsing (komma-desimal, negative/ugyldige verdier). |
| Eksempeldata | `tests/prisma-seed-data.test.ts`, `prisma-seed-main.test.ts` | Formen på seed-dataen (satser, butikker, 10-15 oppdiktede kjøp) — uten database. |

## Manuelle tester for kjerneflytene

Kjørt mot en ekte, kjørende container (`docker compose up`) gjennom hele
utviklingsperioden — ikke bare automatiserte tester. Alle grønt per 2026-12-05.

| Flyt | Resultat |
|---|---|
| Opprette konto / logge inn / logge ut | Fungerer. Feil passord gir en forståelig feilmelding knyttet til feltet (se under). |
| Oppsett (kort, Trumf/SkyTeam, mål/startverdier) | Fungerer, forhåndsutfylles riktig ved gjenbesøk. |
| Registrere kjøp + se Poengfordeling | Fungerer, poeng stemmer mot `docs/vedlegg-satser.md`s testtabell. |
| Se kjøpslisten (Kjøp-fanen, Nylige kjøp) | Fungerer, oppdaterer seg live etter lagring uten å navigere bort. |
| Rette/slette et kjøp | Fungerer, inkl. at man ikke kan redigere/slette en annen brukers kjøp. |
| Hjem (fremdriftsbar, mål-kort) | Fungerer, overført/ventende Trumf-poeng vises korrekt med riktig skjermleser-tekst. |
| Før kjøp (live anbefaling) | Fungerer, oppdateres uten "Beregn"-knapp, riktig kort anbefales. |

## Manuelle tester for feil input

| Scenario | Forventet | Faktisk resultat (verifisert) |
|---|---|---|
| Ugyldig beløp (bokstaver, f.eks. "abc") | Feltfeil, ingenting lagret | Bekreftet automatisk (`tests/registrer-kjop-handlinger.test.ts`) og i nettleser. |
| Negativt beløp | Feltfeil, ingenting lagret | Bekreftet automatisk — `parserKronerTilOre` godtar ikke `-`. |
| Tomt skjema (butikk/beløp/kort/dato tomme) | Feltfeil per felt, ingenting lagret | Bekreftet automatisk for serversiden; bekreftet over ekte HTTP at `sign-up`/`sign-in` også avviser tomme felt (`VALIDATION_ERROR`, 400). |
| Feil passord ved innlogging | Feilmelding knyttet til passord-feltet, ikke en generisk feil | Verifisert over ekte HTTP mot `/api/auth/sign-in/email`: `401 INVALID_EMAIL_OR_PASSWORD`, vist i `logg-inn/page.tsx` som "Feil e-post eller passord." på passord-feltet. |
| Manglende KI-nøkkel | Skjemaet fungerer uten nøkkel (NFR-2) | **Ikke relevant i v1** — ingen KI-avhengig funksjonalitet (fritekstregistrering) er bygget ennå; planlagt i en senere epic (Epic 6). Når den bygges, skal dette punktet testes på nytt mot et faktisk fallback-skjema. |

## Kjente, bevisst utsatte punkter

Se [`../_bmad-output/implementation-artifacts/deferred-work.md`](../_bmad-output/implementation-artifacts/deferred-work.md)
for alle punkter som er funnet, vurdert og bevisst utsatt under utviklingen (med
begrunnelse for hvert), og `.logs/<bruker>/issues.md` for punkter som venter på
manuell nettleser-bekreftelse fra et gruppemedlem.
