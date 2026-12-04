'use server';

/**
 * FR-8 / FR-12 / FR-16 / AR-6: server-handling for Registrer kjøp-skjemaet.
 * `bruker_id` kommer alltid fra `krevSesjon()` (AD-8) — aldri fra
 * klientdata. Skrivingen (`Kjop` + 2 `Poengtransaksjon`-rader) skjer i én
 * Prisma-transaksjon (ARCHITECTURE-SPINE), og feil returneres som
 * `{ ok: false, feil }`, aldri kastet til UI (samme mønster som
 * `oppsett/handlinger.ts`/`oppsett/mal/handlinger.ts`).
 *
 * Validering + poengberegning (butikk-/kort-/sats-oppslag,
 * `beregnKortpoeng`/`beregnTrumfBonusOre`/`beregnTrumfPoeng`) er flyttet til
 * `./kjop-validering.ts`s `validerOgBeregnKjop()` (spec-2-6 AR-6) — gjenbrukt
 * uendret av `(app)/kjop/[id]/handlinger.ts`s `redigerKjop()`, som MÅ bruke
 * nøyaktig samme fremgangsmåte som her.
 */
import { db } from '../db';
import { krevSesjon } from '../krev-sesjon';
import {
  validerOgBeregnKjop,
  GENERELL_FEIL,
  type KjopFeil,
  type KjopInput,
  type KjopPoengfordeling,
} from './kjop-validering';

export type LagreKjopFeil = KjopFeil;
export type { KjopPoengfordeling };

export type LagreKjopResultat =
  | { ok: true; poengfordeling: KjopPoengfordeling }
  | { ok: false; feil: LagreKjopFeil };

export type LagreKjopInput = KjopInput;

export async function lagreKjop(input: LagreKjopInput): Promise<LagreKjopResultat> {
  const sesjon = await krevSesjon();
  const brukerId = sesjon.user.id;

  const beregning = await validerOgBeregnKjop(input, brukerId);
  if (!beregning.ok) {
    return beregning;
  }
  const data = beregning.data;

  try {
    await db.$transaction(async (tx) => {
      const kjop = await tx.kjop.create({
        data: {
          brukerId,
          belopOre: data.belopOre,
          butikk: data.butikkNavn,
          kortId: data.kortId,
          kjopsdato: data.kjopsdato,
          trippelTrumf: data.trippelTrumfGyldig,
        },
      });

      // AR-6: alltid to rader per kjøp — KORT og TRUMF — selv når
      // Trumf-delen er 0 (spec-2-4 Boundaries, ingen unntak).
      await tx.poengtransaksjon.createMany({
        data: [
          {
            kjopId: kjop.id,
            kilde: 'KORT',
            poeng: data.kortpoeng,
            satsId: data.kortSatsId,
            trumfKronerOre: null,
          },
          {
            kjopId: kjop.id,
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
      poengfordeling: { kortpoeng: data.kortpoeng, trumfPoeng: data.trumfPoeng, trumfStottet: data.trumfButikkStottet },
    };
  } catch {
    return { ok: false, feil: { generell: GENERELL_FEIL } };
  }
}
