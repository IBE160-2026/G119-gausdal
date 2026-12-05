/**
 * NFR-6 / AR-8: Oppretter en oppdiktet testbruker README kan vise til, slik
 * at sensor kan logge inn uten å registrere konto manuelt. Skriver
 * User+Account-rader direkte med Prisma (ikke via sign-up over HTTP) og
 * hasher passordet med Better Auths egen `hashPassword` — aldri egen
 * hashing-kode, aldri klartekst i databasen.
 *
 * Idempotent: `app`-tjenesten i docker-compose.yml har
 * `restart: unless-stopped`, så dette skriptet kjører på HVER oppstart, ikke
 * bare første gang. `create()` kan likevel kollidere med en annen prosess
 * som seeder samtidig (en `findUnique` først, så et separat `create()`, er
 * ikke atomisk) — fanger derfor Prismas unik-constraint-feil (`P2002`) og
 * behandler den som «finnes allerede» i stedet for å sjekke først.
 */
import { randomUUID } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import { hashPassword } from 'better-auth/crypto';
import { Prisma } from '@prisma/client';

export const TEST_EPOST = 'petter@eksempel.test';
export const TEST_PASSORD = 'kiwi-trumf-1808';
const TEST_NAVN = 'Petter Testbruker';

// Story 2.1: `db` (src/app/db) importerer src/app/config, som kaster hvis
// DATABASE_URL/BETTER_AUTH_SECRET ikke er satt — det er fint når skriptet
// faktisk kjøres (docker compose / `prisma migrate dev`), men
// tests/prisma-seed-data.test.ts importerer SATS_SEED/BUTIKK_SEED fra
// denne filen UTEN database (AD-11: `npm test` kjører uten nøkler/nettverk).
// Et statisk `import { db } from '../src/app/db'` i toppen av filen ville
// kjørt config-valideringen bare av å importere konstantene. Lazy/dynamisk
// import her gjør at `db` først lastes når en av seed-funksjonene faktisk
// kalles (altså aldri fra testen).
async function hentDb() {
  const { db } = await import('../src/app/db');
  return db;
}

async function main() {
  const db = await hentDb();
  const brukerId = randomUUID();
  const hashetPassord = await hashPassword(TEST_PASSORD);
  const nå = new Date();

  try {
    await db.user.create({
      data: {
        id: brukerId,
        name: TEST_NAVN,
        email: TEST_EPOST,
        emailVerified: false,
        createdAt: nå,
        updatedAt: nå,
        accounts: {
          create: {
            id: randomUUID(),
            accountId: brukerId,
            providerId: 'credential',
            password: hashetPassord,
            createdAt: nå,
            updatedAt: nå,
          },
        },
      },
    });

    console.log(`Seed: testbrukeren ${TEST_EPOST} er opprettet.`);
  } catch (error) {
    const erAlleredeOpprettet =
      error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002';

    if (!erAlleredeOpprettet) {
      throw error;
    }

    console.log(`Seed: testbrukeren ${TEST_EPOST} finnes allerede. Gjør ingenting.`);
  }
}

// Story 1.4 / AR-3: kortkatalogen (Amex Elite, Mastercard Premium) seedes
// idempotent med samme `upsert`-mønster som README nevner som alternativ til
// testbrukerens `create` + fang-P2002-mønster — `upsert` på `kode` er enklere
// her siden radene ikke har noe å kollidere med utover unik-constrainten.
const KORT_SEED = [
  { kode: 'amex-elite', navn: 'Amex Elite' },
  { kode: 'mastercard-premium', navn: 'Mastercard Premium' },
] as const;

async function seedKort() {
  const db = await hentDb();
  for (const kort of KORT_SEED) {
    await db.kort.upsert({
      where: { kode: kort.kode },
      update: { navn: kort.navn },
      create: { kode: kort.kode, navn: kort.navn },
    });
  }

  console.log('Seed: kortkatalogen (Amex Elite, Mastercard Premium) er oppdatert.');
}

// Story 2.1 (AR-3, AR-4, FR-15, SK-5): satser som data, ikke hardkodet i
// `domain/` — denne konstanten er kilden til sannhet. En satsendring (f.eks.
// Mastercard Premium fra 15 til 16) endres HER, ikke i kode, og neste
// `docker compose up` (altså neste `seedSatser()`-kjøring) skriver den nye
// verdien til den eksisterende raden via `upsert` — samme
// "re-asserteres ved hver oppstart"-mønster som KORT_SEED sin `navn`.
//
// Verdiene er hentet fra docs/vedlegg-satser.md («Satser fra product
// brief» og «Trumf»). Fire av de fem er ikke "bekreftet" mot offisiell
// kilde (se docs/verifiseringsliste.md, punkt 1-5 — disse er bare
// "delvis") — `verifisertDato` er derfor `null` på disse fire; det ER
// `[VERIFISER]`-markeringen. Trumf → EuroBonus (punkt 4) ER derimot
// unikt bekreftet ("Status 2026-11-17" i samme dokument), så den har en
// faktisk `verifisertDato`.
//
// `gyldigFra` er satt til 2026-11-17, datoen skjermbildene/kontrollene i
// docs/vedlegg-satser.md er fra for alle fem satsene.
const SATS_GYLDIG_FRA = new Date('2026-11-17T00:00:00.000Z');

export const SATS_SEED = [
  {
    kilde: 'SAS Amex Elite',
    poengtype: 'KORTPOENG',
    verdi: new Prisma.Decimal('20'),
    gyldigFra: SATS_GYLDIG_FRA,
    gyldigTil: null,
    kildeUrl: 'https://www.americanexpress.com/no',
    verifisertDato: null,
  },
  {
    kilde: 'SAS Mastercard Premium',
    poengtype: 'KORTPOENG',
    verdi: new Prisma.Decimal('15'),
    gyldigFra: SATS_GYLDIG_FRA,
    gyldigTil: null,
    kildeUrl: 'https://www.saseurobonusmastercard.no',
    verifisertDato: null,
  },
  {
    kilde: 'Trumf',
    poengtype: 'TRUMF_BONUS',
    verdi: new Prisma.Decimal('1'),
    gyldigFra: SATS_GYLDIG_FRA,
    gyldigTil: null,
    kildeUrl: 'https://www.trumf.no',
    verifisertDato: null,
  },
  {
    kilde: 'Trumf',
    poengtype: 'TRUMF_BONUS_TRIPPEL',
    verdi: new Prisma.Decimal('3'),
    gyldigFra: SATS_GYLDIG_FRA,
    gyldigTil: null,
    kildeUrl: 'https://www.trumf.no',
    verifisertDato: null,
  },
  {
    kilde: 'Trumf',
    poengtype: 'TRUMF_TIL_EUROBONUS',
    verdi: new Prisma.Decimal('13.5'),
    gyldigFra: SATS_GYLDIG_FRA,
    gyldigTil: null,
    kildeUrl: 'https://www.trumf.no',
    // docs/verifiseringsliste.md, "Status 2026-11-17", punkt 4: denne satsen
    // er unikt bekreftet ("Trumf-appen viser at 200,00 Trumf-kroner ga 2 700
    // EuroBonus-poeng") — i motsetning til de fire andre, som fortsatt er
    // bare "delvis"/uverifiserte (verifisertDato: null).
    verifisertDato: new Date('2026-11-17T00:00:00.000Z'),
  },
  {
    kilde: 'Trumf',
    poengtype: 'TRUMF_OVERFORINGSGRENSE',
    // FR-17 / spec-3-2: 200 Trumf-kroner, i øre (AD-5) -- samme tall som
    // bekreftes AV samme kilde som TRUMF_TIL_EUROBONUS (se verifisertDato
    // under), ikke en separat, uverifisert påstand.
    verdi: new Prisma.Decimal('20000'),
    gyldigFra: SATS_GYLDIG_FRA,
    gyldigTil: null,
    kildeUrl: 'https://www.trumf.no',
    // docs/verifiseringsliste.md punkt 4: samme Trumf-app-skjermbilde som
    // bekreftet TRUMF_TIL_EUROBONUS ("200,00 Trumf-kroner ga 2 700
    // EuroBonus-poeng") bekrefter satsen OG overføringsgrensen samtidig.
    verifisertDato: new Date('2026-11-17T00:00:00.000Z'),
  },
] as const;

async function seedSatser() {
  const db = await hentDb();
  for (const sats of SATS_SEED) {
    await db.sats.upsert({
      where: { kilde_poengtype: { kilde: sats.kilde, poengtype: sats.poengtype } },
      update: {
        verdi: sats.verdi,
        gyldigFra: sats.gyldigFra,
        gyldigTil: sats.gyldigTil,
        kildeUrl: sats.kildeUrl,
        verifisertDato: sats.verifisertDato,
      },
      create: { ...sats },
    });
  }

  console.log('Seed: satskatalogen (Amex Elite, Mastercard Premium, Trumf) er oppdatert.');
}

// Story 2.1 (AR-3, AR-4, FR-23): de ni Trumf-butikkene v1 er avgrenset til
// (docs/vedlegg-satser.md, «Oppdatering 2026-11-17» og
// docs/verifiseringsliste.md punkt 6) — Mester Grønn, Norli og Esso er
// bevisst utelatt (nettbutikk-unntak / bare fysisk Trumf-kort, se
// vedlegget). `amexGodtas: true` på alle ni følger den generelle regelen i
// vedlegget («American Express godtas i alle NorgesGruppen- og
// Coop-butikker») siden alle ni er NorgesGruppen-kjeder — selve punktet er
// likevel uverifisert (verifiseringsliste punkt 6, "gjenstår").
export const BUTIKK_SEED = [
  { navn: 'MENY', amexGodtas: true },
  { navn: 'KIWI', amexGodtas: true },
  { navn: 'SPAR', amexGodtas: true },
  { navn: 'Joker', amexGodtas: true },
  { navn: 'CC Mat', amexGodtas: true },
  { navn: "Jacob's", amexGodtas: true },
  { navn: 'Lerøy Mat', amexGodtas: true },
  { navn: 'Nærbutikken', amexGodtas: true },
  { navn: 'Gigaboks', amexGodtas: true },
] as const;

async function seedButikker() {
  const db = await hentDb();
  for (const butikk of BUTIKK_SEED) {
    await db.butikk.upsert({
      where: { navn: butikk.navn },
      update: { amexGodtas: butikk.amexGodtas },
      create: { navn: butikk.navn, amexGodtas: butikk.amexGodtas },
    });
  }

  console.log('Seed: butikkatalogen (de ni Trumf-butikkene) er oppdatert.');
}

// Story 2.1: kjør seed-kjeden bare når filen kjøres direkte som skript
// (`tsx prisma/seed.ts`, enten manuelt eller via prisma.config.ts' `seed`-
// kommando) — ikke bare av å importeres (tests/prisma-seed-data.test.ts
// importerer SATS_SEED/BUTIKK_SEED uten database, se `hentDb()` over).
const erHovedmodul =
  process.argv[1] !== undefined &&
  path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);

if (erHovedmodul) {
  // Løser `db` én gang her og gjenbruker samme referanse i `finally` under —
  // et eget `hentDb()`-kall i `finally` ville feilet uavhengig av (og
  // overskygget) en feil fra selve seed-kjeden, f.eks. hvis DATABASE_URL
  // mangler/er uriktig (se config.ts).
  void (async () => {
    let db: Awaited<ReturnType<typeof hentDb>> | undefined;

    try {
      db = await hentDb();
      await main();
      await seedKort();
      await seedSatser();
      await seedButikker();
    } catch (error) {
      console.error('Seed feilet:', error);
      process.exitCode = 1;
    } finally {
      await db?.$disconnect();
    }
  })();
} else {
  // Story 2.1-review: synlighet hvis vakten over noen gang slår feil ut i
  // produksjon (f.eks. en endring i hvordan skriptet startes) — da hoppes
  // hele seed-kjeden stille over uten dette varselet.
  console.warn('Seed: hovedkjeden ble hoppet over (filen ble importert, ikke kjørt som skript).');
}
