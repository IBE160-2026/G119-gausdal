/**
 * AR-6 (spec-2-6): delt validering + poengberegning for et kjøp, trukket ut
 * av `registrer-kjop/handlinger.ts`s `lagreKjop()` slik at
 * `(app)/kjop/[id]/handlinger.ts`s `redigerKjop()` kan gjenbruke NØYAKTIG
 * samme fremgangsmåte (butikk-oppslag, kort-oppslag, sats-oppslag,
 * poengberegning) — spec-2-6 Boundaries sier dette ALDRI skal dupliseres,
 * ulikt Story 2.5s bevisst dupliserte poeng-sum-hjelper. Ingen
 * `'use server'` her siden filen eksporterer konstanter/typer — bare
 * importert server-side (fra handlinger.ts-filer som selv har
 * `'use server'`), aldri kalt direkte fra klienten.
 *
 * `domain/kortpoeng.ts`/`domain/trumf.ts` gjenbrukes helt uendret — all
 * Sats/Butikk-henting skjer her, ikke i domain/ (spec-2-4 Boundaries).
 */
import { db } from '../db';
import { parserKronerTilOre } from '../oppsett/tall';
import { beregnKortpoeng } from '../../domain/kortpoeng';
import { beregnTrumfBonusOre, beregnTrumfPoeng, erTorsdag } from '../../domain/trumf';
import { DATO_FORMAT } from './dato-format';
import { hentAktivSats, KORT_KODE_TIL_SATS_KILDE, TRUMF_SATS_KILDE } from './sats';

export type KjopFeil = {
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

export type KjopInput = {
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

// Alt det ferdig validerte/utregnede en kaller (lagreKjop/redigerKjop)
// trenger for å selv skrive Kjop + Poengtransaksjon-radene i sin egen
// `db.$transaction` — denne modulen gjør ALDRI selve skrivingen (lagring
// og redigering skiller seg der: create vs. update+deleteMany+createMany).
export type KjopBeregning = {
  belopOre: number;
  butikkNavn: string;
  kortId: string;
  kjopsdato: Date;
  trippelTrumfGyldig: boolean;
  kortpoeng: number;
  kortSatsId: string;
  trumfPoeng: number;
  trumfKronerOre: number | null;
  // `null` spesifikt når Trumf ikke var støttet (butikk utenfor de ni) —
  // samme regel som lagreKjop alltid har fulgt (AR-6).
  trumfSatsId: string | null;
  trumfButikkStottet: boolean;
};

export type KjopBeregningResultat =
  | { ok: true; data: KjopBeregning }
  | { ok: false; feil: KjopFeil };

// Butikknavn-fritekstfeltets lengdegrense — speilet av maxLength på
// "Butikknavn"-inputen i registrer-kjop-form.tsx/rediger-kjop-form.tsx
// (klienten hindrer det meste, men serveren stoler aldri på klienten, se
// Boundaries).
export const BUTIKK_NAVN_MAKS_LENGDE = 100;

export const GYLDIG_BELOP_FEIL = 'Oppgi et gyldig beløp (0 eller mer).';
export const GYLDIG_DATO_FEIL = 'Oppgi en gyldig dato.';
export const FREMTIDIG_DATO_FEIL = 'Kjøpsdatoen kan ikke være i fremtiden.';
export const GENERELL_FEIL = 'Noe gikk feil. Prøv igjen.';

// FR-12: dagens dato som yyyy-mm-dd, samme UTC-tolkning som resten av denne
// filen — brukt til å avvise en kjøpsdato i fremtiden (NFR-8: appen skal
// ikke overestimere poeng før kjøpet faktisk har skjedd).
export function dagensDatoStreng(): string {
  const na = new Date();
  const ar = na.getFullYear();
  const maned = String(na.getMonth() + 1).padStart(2, '0');
  const dag = String(na.getDate()).padStart(2, '0');
  return `${ar}-${maned}-${dag}`;
}

// AR-6: felles validering + poengberegning for lagreKjop OG redigerKjop.
// `brukerId` kommer alltid fra kallerens `krevSesjon()` (AD-8) — denne
// funksjonen slår opp brukerens FAKTISKE BrukerKort på nytt (stoler aldri
// på klienten), og for redigering: slår opp AKTIV sats på nytt for valgt
// kort/Trumf, ikke kjøpets gamle `satsId` (spec-2-6 Boundaries).
//
// `ekstraTillattKortId` (kun brukt av `redigerKjop`, ALDRI av `lagreKjop`):
// kjøpets OPPRINNELIGE `kortId`. Uten dette ville et kjøp blitt en
// permanent blindgate hvis brukeren har byttet bort fra kortet siden
// kjøpet ble lagret (f.eks. et nytt /oppsett-gjennomløp som erstatter
// HELE BrukerKort-settet) — da finnes kortet ikke lenger i
// `brukerKort`, og uten denne unntaksveien ville redigering av ET ANNET
// felt (f.eks. beløp) feilet med "Ugyldig kort." for alltid, selv om
// Kort-raden fortsatt finnes. Når `kortId` matcher nøyaktig denne
// id-en, slås `Kort`-raden opp direkte for å få `kode` til
// sats-mappingen, i stedet for å kreve at brukeren "har" kortet nå.
export async function validerOgBeregnKjop(
  input: KjopInput,
  brukerId: string,
  ekstraTillattKortId?: string,
): Promise<KjopBeregningResultat> {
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
  // ville talt med i Hjems "poeng nå" før det faktisk har skjedd.
  // Strengsammenligning fungerer siden begge sider er yyyy-mm-dd
  // (leksikografisk orden = kronologisk orden).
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

    let kortKode: string | undefined;
    if (valgtBrukerKort) {
      kortKode = valgtBrukerKort.kort.kode;
    } else if (ekstraTillattKortId !== undefined && kortId === ekstraTillattKortId) {
      const kort = await db.kort.findUnique({ where: { id: kortId } });
      kortKode = kort?.kode;
    }

    if (kortKode === undefined) {
      return { ok: false, feil: { kort: 'Ugyldig kort.' } };
    }

    const kortSatsKilde = KORT_KODE_TIL_SATS_KILDE[kortKode];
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
    let trumfSatsId: string | null = null;

    if (trumfButikkStottet) {
      const trumfSats = await hentAktivSats(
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
      trumfSatsId = trumfSats.id;
    }

    return {
      ok: true,
      data: {
        belopOre,
        butikkNavn,
        kortId,
        kjopsdato,
        trippelTrumfGyldig,
        kortpoeng,
        kortSatsId: kortSats.id,
        trumfPoeng,
        trumfKronerOre,
        trumfSatsId,
        trumfButikkStottet,
      },
    };
  } catch {
    return { ok: false, feil: { generell: GENERELL_FEIL } };
  }
}
