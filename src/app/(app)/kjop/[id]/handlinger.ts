'use server';

/**
 * FR-10 / AR-6 / NFR-9/AR-8 (spec-2-6): server-handlinger for å redigere og
 * slette ett enkelt kjøp. BEGGE handlingene slår opp kjøpet og sjekker
 * `kjop.brukerId === brukerId` FØR noe leses/skrives videre — den eneste
 * beskyttelsen mot at en bruker redigerer/sletter en annen brukers kjøp ved
 * å gjette en id (NFR-9/AR-8, spec-2-6 Boundaries). Et uønsket treff
 * returneres som en feil, ALDRI kastet til UI (samme kontrakt som
 * `registrer-kjop/handlinger.ts`s `lagreKjop()`).
 *
 * Validering + poengberegning gjenbrukes UENDRET fra
 * `registrer-kjop/kjop-validering.ts`s `validerOgBeregnKjop()` — redigering
 * slår dermed opp AKTIV sats på nytt for valgt kort/Trumf, ikke kjøpets
 * gamle `satsId` (spec-2-6 Intent/Boundaries, AR-6).
 */
import { Prisma } from '@prisma/client';
import { db } from '../../../db';
import { krevSesjon } from '../../../krev-sesjon';
import {
  validerOgBeregnKjop,
  GENERELL_FEIL,
  type KjopFeil,
  type KjopInput,
  type KjopPoengfordeling,
} from '../../../registrer-kjop/kjop-validering';

export type RedigerKjopInput = KjopInput;
export type RedigerKjopFeil = KjopFeil;
export type { KjopPoengfordeling };

export type RedigerKjopResultat =
  | { ok: true; poengfordeling: KjopPoengfordeling }
  | { ok: false; feil: RedigerKjopFeil };

export type SlettKjopResultat = { ok: true } | { ok: false; feil: { generell: string } };

// Samme feiltekst uansett årsak (ikke funnet ELLER eid av en annen bruker)
// — en mer spesifikk melding ("tilhører en annen bruker") ville lekket
// informasjon om at id-en faktisk finnes (NFR-9/AR-8).
const IKKE_FUNNET_FEIL = 'Fant ikke kjøpet.';

export async function redigerKjop(
  kjopId: string,
  input: RedigerKjopInput,
): Promise<RedigerKjopResultat> {
  const sesjon = await krevSesjon();
  const brukerId = sesjon.user.id;

  // Kjøpets OPPRINNELIGE kortId sendes videre som `ekstraTillattKortId`
  // (se kjop-validering.ts) — uten den ville redigering av ET ANNET felt
  // (f.eks. beløp) vært en permanent blindgate hvis brukeren har byttet
  // bort fra dette kortet siden kjøpet ble lagret.
  let opprinneligKortId: string;

  try {
    const eksisterendeKjop = await db.kjop.findUnique({ where: { id: kjopId } });
    if (!eksisterendeKjop || eksisterendeKjop.brukerId !== brukerId) {
      return { ok: false, feil: { generell: IKKE_FUNNET_FEIL } };
    }
    opprinneligKortId = eksisterendeKjop.kortId;
  } catch {
    return { ok: false, feil: { generell: GENERELL_FEIL } };
  }

  const beregning = await validerOgBeregnKjop(input, brukerId, opprinneligKortId);
  if (!beregning.ok) {
    return beregning;
  }
  const data = beregning.data;

  try {
    await db.$transaction(async (tx) => {
      // NFR-9/AR-8 forsvar-i-dybden: `brukerId` i selve `where`-filteret, i
      // tillegg til eierskaps-sjekken over — selv om en TOCTOU-glipp skulle
      // omgå den sjekken, filtrerer selve skrivingen fortsatt på eier.
      await tx.kjop.update({
        where: { id: kjopId, brukerId },
        data: {
          belopOre: data.belopOre,
          butikk: data.butikkNavn,
          kortId: data.kortId,
          kjopsdato: data.kjopsdato,
          trippelTrumf: data.trippelTrumfGyldig,
        },
      });

      // AR-6: gamle Poengtransaksjon-radene slettes og de to nye (KORT +
      // TRUMF, med AKTIV sats) lages i samme transaksjon som selve
      // Kjop-oppdateringen.
      await tx.poengtransaksjon.deleteMany({ where: { kjopId } });

      await tx.poengtransaksjon.createMany({
        data: [
          {
            kjopId,
            kilde: 'KORT',
            poeng: data.kortpoeng,
            satsId: data.kortSatsId,
            trumfKronerOre: null,
          },
          {
            kjopId,
            kilde: 'TRUMF',
            poeng: data.trumfPoeng,
            satsId: data.trumfSatsId,
            trumfKronerOre: data.trumfKronerOre,
          },
        ],
      });
    });

    return {
      ok: true,
      poengfordeling: {
        kortpoeng: data.kortpoeng,
        trumfPoeng: data.trumfPoeng,
        trumfStottet: data.trumfButikkStottet,
      },
    };
  } catch (feil) {
    // TOCTOU: kjøpet kan i prinsippet bli slettet av en annen forespørsel
    // MELLOM eierskaps-sjekken over og denne transaksjonen. Prisma kaster da
    // "record to update not found" (P2025) — et nytt forsøk ville aldri
    // hjelpe, så denne gir samme IKKE_FUNNET_FEIL som selve eierskaps-sjekken
    // i stedet for den misvisende generelle feilen.
    if (feil instanceof Prisma.PrismaClientKnownRequestError && feil.code === 'P2025') {
      return { ok: false, feil: { generell: IKKE_FUNNET_FEIL } };
    }
    return { ok: false, feil: { generell: GENERELL_FEIL } };
  }
}

export async function slettKjop(kjopId: string): Promise<SlettKjopResultat> {
  const sesjon = await krevSesjon();
  const brukerId = sesjon.user.id;

  try {
    const eksisterendeKjop = await db.kjop.findUnique({ where: { id: kjopId } });
    if (!eksisterendeKjop || eksisterendeKjop.brukerId !== brukerId) {
      return { ok: false, feil: { generell: IKKE_FUNNET_FEIL } };
    }

    // `onDelete: Cascade` på Poengtransaksjon.kjopId tar de to radene med
    // seg — ingen egen `db.$transaction`/deleteMany nødvendig for selve
    // slettingen (spec-2-6 Boundaries/Code Map). `brukerId` i selve
    // `where`-filteret er samme forsvar-i-dybden som redigerKjop (NFR-9/AR-8).
    await db.kjop.delete({ where: { id: kjopId, brukerId } });

    return { ok: true };
  } catch (feil) {
    if (feil instanceof Prisma.PrismaClientKnownRequestError && feil.code === 'P2025') {
      return { ok: false, feil: { generell: IKKE_FUNNET_FEIL } };
    }
    return { ok: false, feil: { generell: GENERELL_FEIL } };
  }
}
