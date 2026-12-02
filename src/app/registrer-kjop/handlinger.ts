'use server';

/**
 * FR-8 / FR-12 / FR-16 / AR-6: server-handling for Registrer kjøp-skjemaet.
 * `bruker_id` kommer alltid fra `krevSesjon()` (AD-8) — aldri fra
 * klientdata. Skrivingen (`Kjop` + 2 `Poengtransaksjon`-rader) skjer i én
 * Prisma-transaksjon (ARCHITECTURE-SPINE), og feil returneres som
 * `{ ok: false, feil }`, aldri kastet til UI (samme mønster som
 * `oppsett/handlinger.ts`/`oppsett/mal/handlinger.ts`).
 *
 * `domain/kortpoeng.ts`/`domain/trumf.ts` gjenbrukes helt uendret — all
 * Sats/Butikk-henting skjer her, ikke i domain/ (spec-2-4 Boundaries).
 */
import { db } from '../db';
import { krevSesjon } from '../krev-sesjon';
import { parserKronerTilOre } from '../oppsett/tall';
import { beregnKortpoeng } from '../../domain/kortpoeng';
import { beregnTrumfBonusOre, beregnTrumfPoeng, erTorsdag } from '../../domain/trumf';
import { DATO_FORMAT } from './dato-format';

export type LagreKjopFeil = {
  belop?: string;
  butikk?: string;
  kort?: string;
  dato?: string;
  generell?: string;
};

export type KjopPoengfordeling = {
  kortpoeng: number;
  trumfPoeng: number;
  // Styrer "ca."-prefikset på Trumf-raden (UX-DR9/UX-DR14) og om
  // forklaringen om butikker utenfor de ni vises (UX-DR12). `false` betyr
  // alltid at trumfPoeng er 0 — ingen sats ble faktisk brukt.
  trumfStottet: boolean;
};

export type LagreKjopResultat =
  | { ok: true; poengfordeling: KjopPoengfordeling }
  | { ok: false; feil: LagreKjopFeil };

export type LagreKjopInput = {
  // Rå kroner-tekst (norsk format) — parses med parserKronerTilOre.
  belop: string;
  // Allerede slått sammen til ett navn av klienten, uavhengig av om det
  // kom fra ett av de ni raske valgene eller "Annen butikk"-fritekst —
  // serveren slår opp dette navnet mot Butikk uansett (spec-2-4
  // Boundaries: "uavhengig av hvilken vei navnet kom fra").
  butikkNavn: string;
  kortId: string;
  // yyyy-mm-dd fra <input type="date">.
  dato: string;
  trippelTrumf: boolean;
};

// Sats.kilde-strengene i SATS_SEED (prisma/seed.ts) er ikke identiske med
// Kort.kode/navn ("SAS Amex Elite" vs. "amex-elite"/"Amex Elite") — denne
// mappingen er det eksplisitte oppslaget, samme hardkodet-kode-mønster som
// AMEX_ELITE_KODE/MASTERCARD_PREMIUM_KODE i (app)/page.tsx og
// oppsett/mal/handlinger.ts.
const KORT_KODE_TIL_SATS_KILDE: Record<string, string> = {
  'amex-elite': 'SAS Amex Elite',
  'mastercard-premium': 'SAS Mastercard Premium',
};

const TRUMF_SATS_KILDE = 'Trumf';

// Butikknavn-fritekstfeltets lengdegrense — speilet av maxLength på
// "Butikknavn"-inputen i registrer-kjop-form.tsx (klienten hindrer det
// meste, men serveren stoler aldri på klienten, se Boundaries).
const BUTIKK_NAVN_MAKS_LENGDE = 100;

const GYLDIG_BELOP_FEIL = 'Oppgi et gyldig beløp (0 eller mer).';
const GYLDIG_DATO_FEIL = 'Oppgi en gyldig dato.';
const FREMTIDIG_DATO_FEIL = 'Kjøpsdatoen kan ikke være i fremtiden.';
const GENERELL_FEIL = 'Noe gikk feil. Prøv igjen.';

// FR-12: dagens dato som yyyy-mm-dd, samme UTC-tolkning som resten av denne
// filen — brukt til å avvise en kjøpsdato i fremtiden (NFR-8: appen skal
// ikke overestimere poeng før kjøpet faktisk har skjedd).
function dagensDatoStreng(): string {
  const na = new Date();
  const ar = na.getFullYear();
  const maned = String(na.getMonth() + 1).padStart(2, '0');
  const dag = String(na.getDate()).padStart(2, '0');
  return `${ar}-${maned}-${dag}`;
}

// "Aktiv" sats = finnes og har ingen sluttdato (AR-4) — `(kilde, poengtype)`
// er den unike nøkkelen Sats-tabellen seedes på (prisma/seed.ts), så dette
// gir alltid høyst én rad.
async function hentAktivSats(kilde: string, poengtype: string) {
  const sats = await db.sats.findUnique({
    where: { kilde_poengtype: { kilde, poengtype } },
  });

  return sats && sats.gyldigTil === null ? sats : null;
}

export async function lagreKjop(input: LagreKjopInput): Promise<LagreKjopResultat> {
  const sesjon = await krevSesjon();
  const brukerId = sesjon.user.id;

  const belopOre = parserKronerTilOre(input.belop);
  if (belopOre === null) {
    return { ok: false, feil: { belop: GYLDIG_BELOP_FEIL } };
  }

  const butikkNavn = input.butikkNavn.trim();
  if (butikkNavn === '') {
    return { ok: false, feil: { butikk: 'Oppgi butikk.' } };
  }
  if (butikkNavn.length > BUTIKK_NAVN_MAKS_LENGDE) {
    return { ok: false, feil: { butikk: `Butikknavn kan være maks ${BUTIKK_NAVN_MAKS_LENGDE} tegn.` } };
  }

  const kortId = input.kortId.trim();
  if (kortId === '') {
    return { ok: false, feil: { kort: 'Velg et kort.' } };
  }

  if (!DATO_FORMAT.test(input.dato)) {
    return { ok: false, feil: { dato: GYLDIG_DATO_FEIL } };
  }

  // FR-12: samme UTC-midnatt-tolkning som domain/trumf.ts' erTorsdag()
  // dokumenterer — en dato-only streng tolkes som UTC midnatt og faller på
  // samme kalenderdag lokalt uten forskyvning.
  const kjopsdato = new Date(`${input.dato}T00:00:00.000Z`);
  if (Number.isNaN(kjopsdato.getTime())) {
    return { ok: false, feil: { dato: GYLDIG_DATO_FEIL } };
  }

  // NFR-8: appen skal ikke overestimere poeng — et kjøp datert i fremtiden
  // ville talt med i Hjems "poeng nå" før det faktisk har skjedd. Strengsammenligning
  // fungerer siden begge sider er yyyy-mm-dd (leksikografisk orden = kronologisk orden).
  if (input.dato > dagensDatoStreng()) {
    return { ok: false, feil: { dato: FREMTIDIG_DATO_FEIL } };
  }

  try {
    // Server stoler aldri på klienten (Boundaries) — slår opp brukerens
    // faktiske BrukerKort på nytt, samme mønster som
    // oppsett/mal/handlinger.ts' Companion Ticket/Fly Premium-resjekk.
    const [brukerKort, butikk] = await Promise.all([
      db.brukerKort.findMany({ where: { brukerId }, include: { kort: true } }),
      // Case-insensitivt oppslag — "Annen butikk"-fritekst kan komme inn med
      // avvikende store/små bokstaver (f.eks. "kiwi") og skal fortsatt matche
      // en av de ni Trumf-butikkene, ikke stille tapes Trumf-poeng.
      db.butikk.findFirst({ where: { navn: { equals: butikkNavn, mode: 'insensitive' } } }),
    ]);

    const valgtBrukerKort = brukerKort.find((bk) => bk.kortId === kortId);
    if (!valgtBrukerKort) {
      return { ok: false, feil: { kort: 'Ugyldig kort.' } };
    }

    const kortSatsKilde = KORT_KODE_TIL_SATS_KILDE[valgtBrukerKort.kort.kode];
    const kortSats = kortSatsKilde ? await hentAktivSats(kortSatsKilde, 'KORTPOENG') : null;
    if (!kortSats) {
      // Et kort uten en kjent sats er fortsatt et kort-relatert problem (f.eks.
      // en tredje korttype lagt til uten å oppdatere KORT_KODE_TIL_SATS_KILDE) —
      // feilen hører til `kort`-feltet, ikke den generiske `generell`-teksten.
      return { ok: false, feil: { kort: 'Fant ingen gyldig sats for dette kortet.' } };
    }

    const kortpoeng = beregnKortpoeng(belopOre, kortSats.verdi.toNumber());

    // UX-DR12: butikk utenfor de ni Trumf-butikkene gir ingen Trumf-del —
    // men kortpoeng regnes uansett (se over). `erTorsdag` alene er
    // nødvendig, men ikke tilstrekkelig for Trippel-Trumf-satsen (se
    // domain/trumf.ts) — serveren re-validerer avkrysningen mot datoen i
    // stedet for å stole på klienten.
    const trumfButikkStottet = butikk !== null;
    const trippelTrumfGyldig = input.trippelTrumf && erTorsdag(kjopsdato);

    let trumfPoeng = 0;
    let trumfKronerOre: number | null = null;
    let trumfSats: Awaited<ReturnType<typeof hentAktivSats>> = null;

    if (trumfButikkStottet) {
      trumfSats = await hentAktivSats(
        TRUMF_SATS_KILDE,
        trippelTrumfGyldig ? 'TRUMF_BONUS_TRIPPEL' : 'TRUMF_BONUS',
      );
      if (!trumfSats) {
        return { ok: false, feil: { generell: 'Fant ingen gyldig Trumf-sats.' } };
      }

      const trumfTilEurobonusSats = await hentAktivSats(TRUMF_SATS_KILDE, 'TRUMF_TIL_EUROBONUS');
      if (!trumfTilEurobonusSats) {
        return { ok: false, feil: { generell: 'Fant ingen gyldig Trumf-omregningssats.' } };
      }

      // `true`: denne grenen kjører bare inni `if (trumfButikkStottet)`, så
      // butikken er alltid en av de ni Trumf-butikkene her.
      trumfKronerOre = beregnTrumfBonusOre(belopOre, trumfSats.verdi.toNumber(), true);
      trumfPoeng = beregnTrumfPoeng(trumfKronerOre, trumfTilEurobonusSats.verdi.toNumber());
    }

    await db.$transaction(async (tx) => {
      const kjop = await tx.kjop.create({
        data: {
          brukerId,
          belopOre,
          butikk: butikkNavn,
          kortId,
          kjopsdato,
          trippelTrumf: trippelTrumfGyldig,
        },
      });

      // AR-6: alltid to rader per kjøp — KORT og TRUMF — selv når
      // Trumf-delen er 0 (spec-2-4 Boundaries, ingen unntak).
      await tx.poengtransaksjon.createMany({
        data: [
          {
            kjopId: kjop.id,
            kilde: 'KORT',
            poeng: kortpoeng,
            satsId: kortSats.id,
            trumfKronerOre: null,
          },
          {
            kjopId: kjop.id,
            kilde: 'TRUMF',
            poeng: trumfPoeng,
            satsId: trumfButikkStottet ? trumfSats!.id : null,
            trumfKronerOre,
          },
        ],
      });
    });

    return {
      ok: true,
      poengfordeling: { kortpoeng, trumfPoeng, trumfStottet: trumfButikkStottet },
    };
  } catch {
    return { ok: false, feil: { generell: GENERELL_FEIL } };
  }
}
