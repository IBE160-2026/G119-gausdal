- source_spec: `_bmad-output/implementation-artifacts/spec-1-2-tema-og-navigasjonsskall.md`
  summary: Legg til komponenttest-infrastruktur (jsdom + @testing-library/react, utvid vitest sitt `include` til `.test.tsx`) og en regresjonstest som bekrefter at `NedreNavigasjon` setter `aria-current="page"` på nøyaktig den aktive fanen.
  evidence: Verifisert at ingen test i dag kan rendre React-komponenter — `vitest.config.ts` har `environment: 'node'` og `include: ['tests/**/*.test.ts']`, og `package.json` har ingen `@testing-library/react`/`jsdom`. En regresjon i aktiv-fane-logikken (f.eks. endret til `startsWith`) ville derfor ikke bli fanget av `npm test`/`lint`/`build`. Funnet uavhengig av to reviewere (blind-hunter og verification-gap).

- source_spec: `_bmad-output/implementation-artifacts/spec-1-2-tema-og-navigasjonsskall.md`
  summary: Gi hver rute (`/for-kjop`, `/kjop`, `/meg`, og etter hvert Hjem) sin egen `metadata.title` i stedet for å dele rot-layoutens statiske tittel, så skjermleser-brukere hører at navigasjon faktisk skjedde.
  evidence: Verifisert at kun rot-layouten setter `metadata.title`; ingen av de fire rutene overstyrer den per side. Ikke krevd av Story 1.2s frosne akseptkriterier (de krever navn+tilstand på fanene, ikke dokumenttittel), derfor utsatt i stedet for å utvide omfanget midt i byggingen.

- source_spec: `_bmad-output/implementation-artifacts/spec-1-3-opprette-konto-og-logge-inn-og-ut.md`
  summary: La `krevSesjon()` ta vare på hvilken side brukeren faktisk ba om (f.eks. via `?next=`), og send henne dit etter innlogging i stedet for alltid til Hjem.
  evidence: Reelt UX-tap for dype lenker (f.eks. å dele en lenke til `/meg`), men Story 1.3s frosne akseptkriterium sier eksplisitt "jeg kommer til Hjem" ved innlogging. Å bygge retur-til-forespurt-side nå ville gått forbi det frosne kriteriet uten å renegotiere intent. Funnet av blind-hunter.

- source_spec: `_bmad-output/implementation-artifacts/spec-1-3-opprette-konto-og-logge-inn-og-ut.md`
  summary: Utvid automatisert testdekning for hele auth-flyten — sign-up/sign-in/sign-out og feilkode-til-feltmelding-mappingen i `logg-inn`/`opprett-konto` — utover den ene `krevSesjon()`-testen lagt til i denne runden.
  evidence: Reelt, men full dekning av disse flytene uten database/nettverk i tester (prosjektets AD-2/AR-11-konvensjon: `npm test` skal kjøre uten database/nettverk) er en større endring enn denne runden. Funnet av blind-hunter.

- source_spec: `_bmad-output/implementation-artifacts/spec-1-3-opprette-konto-og-logge-inn-og-ut.md`
  summary: Automatisert test som beviser at `prisma/seed.ts` faktisk er idempotent (kjør `main()` to ganger mot en reell database og bekreft at andre kjøring ikke feiler).
  evidence: Selve koden er gjort idempotent i denne runden (atomisk `upsert`/fanget P2002), men å teste det automatisk krever databasetilkoblet testinfrastruktur prosjektet bevisst ikke har (AD-2/AR-11). Verifisert manuelt to ganger i stedet. Funnet av verification-gap-reviewer.

- source_spec: `_bmad-output/implementation-artifacts/spec-1-3-opprette-konto-og-logge-inn-og-ut.md`
  summary: Vurder produksjonshåndtering av hemmeligheter (f.eks. `BETTER_AUTH_SECRET`) når publisering planlegges — i dag deler den samme "lokal standardverdi i docker-compose.yml"-mønsteret som `POSTGRES_PASSWORD`, uten varsel hvis standardverdien brukes i en produksjonslignende utrulling.
  evidence: Følger et allerede godkjent mønster fra Story 1.1 (AD-10), men produksjonshemmeligheter er eksplisitt utsatt arkitektur-bredt til publiseringsfasen ("avgjøres når kjernen kjører lokalt"). Funnet av blind-hunter.

- source_spec: `_bmad-output/implementation-artifacts/spec-1-4-velge-kort-trumf-og-type-bonusreiser.md`
  summary: Håndter samtidige/doble innsendinger av oppsett-skjemaet (dobbeltklikk, to faner/enheter) — i dag kan et kappløp mellom to `lagreOppsett`-kall for samme bruker gi et overraskende sluttresultat siden `BrukerKort` erstattes, ikke slås sammen.
  evidence: Reelt, men lav sannsynlighet (én bruker, ett oppsett, rett etter registrering) og ingen kryss-bruker-risiko (transaksjonen er alltid filtrert på egen `brukerId`). Optimistisk låsing er ikke krevd av noe AD/AC. Funnet uavhengig av tre reviewere (blind-hunter, edge-case-hunter, verification-gap).

- source_spec: `_bmad-output/implementation-artifacts/spec-1-4-velge-kort-trumf-og-type-bonusreiser.md`
  summary: Automatisert testdekning for `lagreOppsett()`s feltvalidering og "erstatt ikke slå sammen"-transaksjonen, og for at `oppsett/page.tsx` kobler `trumfKoblet`/`kunSas` til riktig prop (ikke byttet om) ved forhåndsutfylling.
  evidence: Reelt, men krever database-mocking (`db.$transaction`/`db.kort`/`db.brukerKort`) tilsvarende `krevSesjon()`-testens mønster, som ikke er etablert for skrivetransaksjoner i prosjektet ennå. Verifisert manuelt i stedet (frittstående script + `curl` mot serialiserte props). Funnet av verification-gap-reviewer.

- source_spec: `_bmad-output/implementation-artifacts/spec-1-4-velge-kort-trumf-og-type-bonusreiser.md`
  summary: Eksplisitte kjøretids-typesjekker (`typeof`/`Array.isArray`) i `lagreOppsett()` for `trumfKoblet`/`kortKoder`, i tilfelle et håndlaget (ikke-UI) kall til server-handlingen med feil typer.
  evidence: Delvis adressert av den nye ytre try/catch-en (en feil type gir nå `{ ok: false }` i stedet for å krasje), men selve feltspesifikke feilmeldingen for akkurat dette tilfellet er lav prioritet — Server Actions er ikke behandlet som en hardnet offentlig API-grense noe annet sted i kodebasen. Funnet av edge-case-hunter.

- source_spec: `_bmad-output/implementation-artifacts/spec-1-4-velge-kort-trumf-og-type-bonusreiser.md`
  summary: Re-sjekk at `better-auth`s Prisma-generator fortsatt bevarer de håndlagte back-relation-feltene (`brukerKort`, `brukerProfil`) på `User` hvis/når `npx auth generate` kjøres på nytt (f.eks. når `auth.ts` endres i en senere historie).
  evidence: I dag bekreftet trygt for `better-auth@1.7.28` mot PR better-auth/better-auth#12896 (se `schema.prisma`s kommentar og spec-1-4 Boundaries), men ingen automatisert sjekk fanger opp om en fremtidig versjon endrer denne oppførselen. Funnet av blind-hunter.

- source_spec: `_bmad-output/implementation-artifacts/spec-1-5-velge-mal-og-legge-inn-startverdier.md`
  summary: Trekk ut en delt hjelpefunksjon for "slå opp BrukerKort, bygg et kortKoder-sett"-logikken som i dag er nær-duplisert i `src/app/oppsett/mal/page.tsx` (visningsgating) og `src/app/oppsett/mal/handlinger.ts` (sikkerhets-revalidering).
  evidence: Reelt, men de to stedene tjener ulike formål (visning vs. autoritativ server-sjekk) og duplikasjonen er bare 3 linjer — en beskjeden, ikke-blokkerende forbedring. Funnet av blind-hunter.

- source_spec: none
  summary: "Slett konto"-delen av Story 1.7 (bunnark med bekreftelse, full sletting av BrukerProfil/BrukerKort/kontoen selv, NFR-9/AR-8) utsettes til egen historie.
  evidence: Story 1.7 i epics.md dekker to uavhengig leverbare deler — (A) redigere kort/mål/startverdier på Meg-fanen og (B) slette konto. Brukeren valgte å dele og bygge (A) først; (B) er en egen, uavhengig destruktiv flyt som kan bygges/gjennomgås separat.

- source_spec: `_bmad-output/implementation-artifacts/spec-1-7-meg-endre-oppsett-og-saldoer.md`
  summary: `(app)/page.tsx` (Hjem) og `(app)/meg/page.tsx` returnerer bare `null` (blank side, ingen melding) hvis `BrukerProfil` mangler/`poengmal` er `null`, og ingen av dem fanger en kastet feil fra sitt `Promise.all`-kall (bare håndterer "kallet lyktes men ga ufullstendig data", ikke "kallet kastet").
  evidence: Reelt, men pre-eksisterende mønster fra Story 1.6 (ikke innført av Story 1.7, som bare kopierte det samme mønsteret til Meg). "Skal ikke skje" siden `(app)/layout.tsx` redirecter ellers — en forbigående DB-feil i det nøyaktige vinduet mellom layoutets sjekk og siden selv ville likevel vise en tom side uten forklaring. Funnet av blind-hunter og edge-case-hunter.

- source_spec: `_bmad-output/implementation-artifacts/spec-1-7-meg-endre-oppsett-og-saldoer.md`
  summary: `SaldoForm` sender `poengmal`/`harCompanionTicket`/`harFlyPremium` fra faste props satt ved første rendering — redigerer brukeren samme profil i en annen fane samtidig, kan et "Lagre"-klikk i denne fanen overskrive en nyere verdi med en gammel (lost update, ingen optimistisk låsing).
  evidence: Samme lav-sannsynlighet-vurdering som det identiske, allerede utsatte funnet for `oppsett-form.tsx` i Story 1.4s deferred-work.md-oppføring over: én bruker, ett oppsett, ingen samtidighetslåsing krevd av noe AD/AC. Funnet av blind-hunter og edge-case-hunter.

- source_spec: `_bmad-output/implementation-artifacts/spec-1-7-meg-endre-oppsett-og-saldoer.md`
  summary: `saldo-form.tsx`s egen klient-logikk (feltfeil-visning, forhåndsutfylling, knapp-tilstand) har ingen automatisert test utover det den nye `tests/meg-page.test.ts` (fra samme review-runde) dekker for `page.tsx`.
  evidence: Krever `@testing-library/react`/jsdom, som prosjektet bevisst ikke har (samme grense allerede utsatt i Story 1.2s deferred-work.md-oppføring om komponenttest-infrastruktur). Funnet av blind-hunter.

- source_spec: `_bmad-output/implementation-artifacts/spec-1-7-meg-endre-oppsett-og-saldoer.md`
  summary: `SaldoForm`s faste videresending av `harCompanionTicket`/`harFlyPremium` til `lagreMal()` er utestet — en ombyttet eller droppet verdi i payloaden ville ikke blitt fanget av noen eksisterende test.
  evidence: Krever enten `@testing-library/react` (ikke installert) eller en `lagreMal`-enhetstest med mocket `db` — den siste er gjennomførbar, men rører kode utenfor denne diffen (`src/app/oppsett/mal/handlinger.ts` er gjenbrukt uendret per spec-ens Boundaries). Funnet og selv vurdert av verification-gap-reviewer, bekreftet av meg.

- source_spec: `_bmad-output/implementation-artifacts/spec-1-7-meg-endre-oppsett-og-saldoer.md`
  summary: `AMEX_ELITE_KODE`/`MASTERCARD_PREMIUM_KODE` er nå hardkodet i fire filer (`(app)/page.tsx`, `(app)/meg/page.tsx`, `oppsett/mal/handlinger.ts`, og en inline-literal i `oppsett/mal/page.tsx`) i stedet for én delt konstant/modul.
  evidence: Pre-eksisterende duplisering fra Story 1.5/1.6 — Story 1.7 la bare til en fjerde forekomst av samme mønster, endret ikke noe. Endres kortkodene én plass, må de endres fire steder. Funnet av blind-hunter.

- source_spec: `_bmad-output/implementation-artifacts/spec-1-8-meg-se-e-post-og-bytte-passord.md`
  summary: `ByttPassordForm`s egen klient-logikk (feltfeil-visning, "er de nye passordene like"-sjekken, bekreftelsesmelding) har ingen automatisert test.
  evidence: Samme `@testing-library/react`-grense som allerede utsatt for `SaldoForm` i Story 1.7s deferred-work.md-oppføring — prosjektet har bevisst ikke denne infrastrukturen (se også Story 1.2s opprinnelige oppføring). Alle fire scenarier (vis e-post, gyldig bytte, feil nåværende passord, for kort nytt passord) er i stedet verifisert direkte mot Better Auths ekte `/api/auth/change-password`-endepunkt i Docker.

- source_spec: `_bmad-output/implementation-artifacts/spec-2-1-satser-og-butikker-som-data.md`
  summary: `Sats` overskriver (ikke versjonerer) en satsendring i samme rad — i spenning med `gyldigFra`/`gyldigTil`-feltene, som ser ut til å støtte flere tidsavgrensede rate-perioder. Hvis en fremtidig regelmotor (2.2/2.3/2.6) skal beregne poeng for et gammelt kjøp på nytt (f.eks. ved redigering), ville den i dag bruke DAGENS sats, ikke satsen som gjaldt på kjøpstidspunktet.
  evidence: Reelt designspørsmål, men avhenger av hvordan 2.2/2.3 faktisk kommer til å lese `Sats` — ukjent før de bygges, og denne historien bygger bevisst ikke regelmotoren. Funnet av blind-hunter.

- source_spec: `_bmad-output/implementation-artifacts/spec-2-1-satser-og-butikker-som-data.md`
  summary: `Butikk` har ingen `kildeUrl`/`verifisertDato`-ekvivalent, selv om `amexGodtas` er eksplisitt uverifisert (`docs/verifiseringsliste.md` punkt 6) — statusen lever bare i en kodekommentar, ikke i spørrbar data slik `Sats.verifisertDato` gjør.
  evidence: AR-4 definerer verifiseringsfeltene eksplisitt for `Sats`, ikke for `Butikk` — epics.mds egen AC for Butikk krever bare `amexGodtas`. Matcher eksisterende, allerede godkjent kravavgrensning, men en rimelig fremtidig forbedring. Funnet av blind-hunter.

- source_spec: `_bmad-output/implementation-artifacts/spec-2-1-satser-og-butikker-som-data.md`
  summary: `Sats.poengtype` er en ren `String` uten database-enum/CHECK-constraint — en fremtidig skrivefeil i en ny rad (f.eks. `"KORTPOEN"`) ville blitt lagret uten varsel.
  evidence: Ingen kode leser `poengtype` ennå (regelmotoren bygges først i 2.2/2.3), så risikoen er ikke reell før den koden finnes. Funnet av blind-hunter.

- source_spec: `_bmad-output/implementation-artifacts/spec-2-1-satser-og-butikker-som-data.md`
  summary: Ingen `$transaction` rundt de enkeltvise `upsert`-kallene i `seedSatser()`/`seedButikker()` — en feil midtveis i en reseed kunne gi en delvis oppdatert ratetabell uten rollback.
  evidence: Identisk, uendret mønster i `seedKort()` fra før denne historien — ikke noe nytt innført her. Funnet av blind-hunter.

- source_spec: `_bmad-output/implementation-artifacts/spec-2-4-registrere-kjop-med-skjema-og-se-poengfordelingen.md`
  summary: `lagreKjop()` sjekker `BrukerKort`-medlemskap for valgt kort FØR `db.$transaction`, ikke på nytt inni selve transaksjonen — et kappløp mot en samtidig `/oppsett`-lagring (som erstatter `BrukerKort` helt) kunne i prinsippet la et kjøp lagres med et kort brukeren akkurat fjernet.
  evidence: Samme lav-sannsynlighet-vurdering som identiske, allerede utsatte funn for `oppsett-form.tsx` (Story 1.4) og `SaldoForm` (Story 1.7): én bruker, ingen samtidighetslåsing krevd av noe AD/AC. Funnet av edge-case-hunter.

- source_spec: `_bmad-output/implementation-artifacts/spec-2-4-registrere-kjop-med-skjema-og-se-poengfordelingen.md`
  summary: `lagreKjop()`s `input.trippelTrumf` er ikke eksplisitt koertet til `Boolean` før bruk — en forfalsket, ikke-boolsk verdi fra et direkte (ikke-UI) kall ville gi en Prisma-feil fanget inn i den generiske "Noe gikk feil"-meldingen i stedet for en feltspesifikk feil.
  evidence: Matcher et allerede eksisterende, codebase-bredt mønster — ingen annen Server Action (f.eks. `oppsett/mal/handlinger.ts`s `harCompanionTicket`/`harFlyPremium`) koerter sine boolske input-felt til `Boolean` heller. Funnet av edge-case-hunter.

- source_spec: `_bmad-output/implementation-artifacts/spec-2-4-registrere-kjop-med-skjema-og-se-poengfordelingen.md`
  summary: `src/app/registrer-kjop/page.tsx`s `Promise.all` (henting av `BrukerKort`/`Butikk`) og `(app)/page.tsx`s nye `poengtransaksjon.aggregate`-kall har ingen egen try/catch — en forbigående databasefeil ville vise en ustylet Next.js-feilside i stedet for en gradvis degradert side.
  evidence: Identisk, uendret mønster som `(app)/page.tsx`s eksisterende `Promise.all` siden Story 1.6 (allerede funnet og utsatt i tidligere historiers review-runder denne sesjonen). Funnet av edge-case-hunter.

- source_spec: `_bmad-output/implementation-artifacts/spec-2-6-rette-og-slette-et-kjop.md`
  summary: Alle catch-blokker i `registrer-kjop/kjop-validering.ts` og `(app)/kjop/[id]/handlinger.ts` (samt den allerede eksisterende `lagreKjop`) returnerer `{ ok: false }` uten å logge selve feilen (`console.error`) — en reell DB-feil/deadlock under lagring, redigering eller sletting blir usynlig i produksjon.
  evidence: Pre-eksisterende mønster i hele kodebasen siden `lagreKjop` (Story 2.4), ikke innført av Story 2.6 — denne historien dobler det inn i to nye handlinger uten å adressere mangelen. Funnet av blind-hunter.

- source_spec: `_bmad-output/implementation-artifacts/spec-2-6-rette-og-slette-et-kjop.md`
  summary: Ingen automatisert test dekker `rediger-kjop-form.tsx`s faktiske klikk-/navigasjonsoppførsel (f.eks. at `router.push('/kjop')` + `router.refresh()` faktisk kalles ved vellykket lagring/sletting) eller `Bekreftelsesark`s faktiske Avbryt/Slett-klikk — bare serverhandlingene og statisk markup er testet.
  evidence: Bekreftet at hele prosjektet mangler `@testing-library/react`/jsdom (samme grense som Story 1.2/1.7/1.8s allerede utsatte oppføringer om komponenttest-infrastruktur) — ikke noe som skal løses i én historie. Manuell nettleser-verifisering er fallbacken. Funnet av verification-gap-reviewer.

- source_spec: `_bmad-output/implementation-artifacts/spec-3-2-fremdriftsbar-pa-hjem.md`
  summary: Enhver ny/endret rad i `SATS_SEED` (som den nye `TRUMF_OVERFORINGSGRENSE`-raden) krever at `npx prisma db seed` kjøres på nytt i et allerede provisjonert miljø — appen seeder ikke automatisk ved oppstart. Fram til det er gjort, slår `hentAktivSats` feil og Hjem faller tilbake til 0/0 for Trumf-delen, stille.
  evidence: Reelt, men ingen miljø utenom lokal utvikling finnes ennå — Epic 5 ("publisering på Vercel") er fortsatt backlog. Bør tas med som et sjekkpunkt når publiseringshistorien bygges. Funnet av blind-hunter.

- source_spec: `_bmad-output/implementation-artifacts/spec-4-2-for-kjop-skjermen.md`
  summary: `Poengfordeling`/`registrer-kjop/kjop-validering.ts` (Story 2.4) gater ALDRI Trumf-poeng på `trumfKoblet` — i motsetning til Story 4.1/4.2s eksplisitte AC-krav om at "Før kjøp"-anbefalingen skal vise 0 Trumf-poeng (med forklaring) når Trumf ikke er koblet. En bruker kan derfor se et Trumf-tall i "Før kjøp" og et ANNET (høyere) tall i Poengfordelingen rett etter å ha registrert det nøyaktig samme kjøpet.
  evidence: Reelt og bekreftet ved å lese `kjop-validering.ts` på nytt — ingen `trumfKoblet`-sjekk finnes der. Pre-eksisterende siden Story 2.4 (før Epic 3 innførte `trumfKoblet`-gating-konseptet i det hele tatt), ikke en regresjon fra Story 4.2, som korrekt følger sin egen, nyere AC. Funnet av blind-hunter.

- source_spec: `_bmad-output/implementation-artifacts/spec-4-2-for-kjop-skjermen.md`
  summary: Ingen automatisert lint-regel/test hindrer `for-kjop-form.tsx` fra å noensinne kalle en Server Action eller `fetch` for selve anbefalingsberegningen — i dag bare bekreftet manuelt (grep), ikke håndhevet.
  evidence: Reelt, men å bygge en egen vakt for akkurat denne ene komponentens arkitektur-garanti er mer infrastruktur enn denne historien skal bygge — koderegjennomgang + den eksisterende domainBoundary-lint-regelen (AR-2) er de etablerte sikringsnettene i dag. Funnet av verification-gap-reviewer.

- source_spec: `_bmad-output/implementation-artifacts/spec-5-2-eksempeldata-som-viser-appen.md`
  summary: `seedTestbrukerProfil()`s "allerede seedet"-vakt sjekker bare om MINST ett `Kjop` finnes, ikke om alle 13 faktisk ble skrevet — hvis prosessen dør midt i løkken (f.eks. etter rad 3 av 13), vil hver senere kjøring se den ene raden og aldri fullføre resten. Permanent, ufullstendig eksempeldata uten noen gjenopprettingsvei.
  evidence: Reelt, men lav sannsynlighet i praksis (13 lette, sekvensielle lokale DB-transaksjoner uten nettverkskall) og fiksen krever en mer kompleks per-rad-dedup (ikke bare "finnes minst én") for å ikke risikere dobbel-innsetting av radene som allerede lyktes. Funnet av blind-hunter.
