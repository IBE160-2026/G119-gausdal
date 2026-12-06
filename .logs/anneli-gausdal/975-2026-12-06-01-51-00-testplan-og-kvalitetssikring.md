# Testplan og kvalitetssikring dokumentert

## 2026-12-06 kl. 01:51 — Anneli Gausdal

### Oppgave
Implementere `_bmad-output/implementation-artifacts/spec-5-4-testplan-og-kvalitetssikring.md`
(Story 5.4, fjerde historie i Epic 5): en sensor skal kunne se hva som er testet,
hvordan, og minst tre konkrete eksempler på feil i KI-generert kode som ble funnet og
rettet.

### Plan
Ny `docs/testplan.md` (automatiserte testfiler og hva de dekker, manuelle
kjerneflyt-tester, feil-input-tester) og ny `docs/prosess/ki-feil-funnet-og-rettet.md`
(fire konkrete eksempler, hver med fil/scenario/funnet-av/rettet-med, lenket til
spec-filenes Review Triage Log og faktisk commit-hash).

### Resultat
**Automatiserte tester:** tabell over alle 27 testfilene, kategorisert (regelmotor,
sesjon/tilgang, server-handlinger, sider, komponenter, formatering, eksempeldata) --
246 tester, alle grønt.

**Manuelle feil-input-tester:** to NYE, ekte HTTP-sjekker kjørt akkurat nå for radene
som ikke allerede var dekket automatisk: feil passord
(`POST /api/auth/sign-in/email` -> `401 INVALID_EMAIL_OR_PASSWORD`, vist som "Feil
e-post eller passord." på passord-feltet) og tomt skjema
(`POST /api/auth/sign-up/email` med tomme felt -> `400 VALIDATION_ERROR`). "Manglende
KI-nøkkel"-raden merket eksplisitt "ikke relevant i v1" -- ingen KI-funksjonalitet er
bygget ennå (Epic 6), fremfor å late som et testresultat finnes for noe som ikke gjør
det.

**Fire KI-feil-eksempler** (mer enn AC-ens tre), alle kryssjekket mot spec-filenes
faktiske Review Triage Log-tekst og `git log`-hasher:
1. Story 2.5: `router.refresh()` manglet fra den faktiske lagre-suksess-stien --
   "Nylige kjøp" oppdaterte seg aldri live, nøyaktig den funksjonen Anneli ba om.
2. Story 2.6: redigering av et kjøp ble en permanent blindgate hvis brukerens
   kortoppsett var endret siden kjøpet ble registrert.
3. Story 4.2: "Trumf: 0 poeng" vist uten forklaring når Trumf ikke var koblet, i en
   butikk som faktisk ER en av de ni.
4. Story 2.4: "ca. 0 poeng" ga en falsk antydning om usikkerhet ved et eksakt
   0-resultat.

Dokumentet forklarer eksplisitt at disse ble funnet og rettet FØR commit (prosessens
eget kodegjennomgangs-steg), ikke i en senere, separat fix-commit -- den committede
koden er allerede den rettede versjonen.

`npm run lint`/`tsc --noEmit`/`npm test` kjørt for god ordens skyld (ingen kode rørt)
-- 246/246, 0 feil.

**Landet i 2 commits** på `claude/eager-carson-eldvjj`: dd743f5 (testplan + prosess-
dokument), c71fffb (spec til `done`, sprint-status). `sprint-status.yaml` har
`5-4-testplan-...` satt til `done`.

### Åpne punkter
- Ingen nye.
- Ikke pushet til GitHub ennå.

Speiles i `issues.md` (ingen nye punkter denne gangen).
