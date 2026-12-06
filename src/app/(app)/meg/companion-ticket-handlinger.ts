'use server';

/**
 * FR-19 (Annelis forslag 2026-12-06): server-handling for Companion Ticket-
 * utløpsdatoen på Meg. Egen, liten handling (ikke bolted inn i
 * oppsett/mal/handlinger.tss lagreMal(), som også brukes av onboardingen --
 * utløpsdatoen er bare relevant/redigerbar fra Meg, etter at en billett
 * faktisk kan være opptjent). `bruker_id` kommer alltid fra `krevSesjon()`
 * (AD-8), aldri fra klientdata.
 */
import { krevSesjon } from '../../krev-sesjon';
import { db } from '../../db';
import { DATO_FORMAT } from '../../registrer-kjop/dato-format';

export type LagreCompanionTicketUtlopsdatoFeil = {
  utlopsdato?: string;
  generell?: string;
};

export type LagreCompanionTicketUtlopsdatoResultat =
  | { ok: true }
  | { ok: false; feil: LagreCompanionTicketUtlopsdatoFeil };

const GYLDIG_DATO_FEIL = 'Oppgi en gyldig dato.';
const GENERELL_FEIL = 'Noe gikk feil. Prøv igjen.';

// Tom streng -> fjerner datoen (brukeren har f.eks. innløst/mistet billetten
// og vil nullstille feltet) -- ikke en feil, et gyldig valg.
export async function lagreCompanionTicketUtlopsdato(
  utlopsdato: string,
): Promise<LagreCompanionTicketUtlopsdatoResultat> {
  const sesjon = await krevSesjon();
  const brukerId = sesjon.user.id;
  const trimmet = utlopsdato.trim();

  let dato: Date | null = null;
  if (trimmet !== '') {
    if (!DATO_FORMAT.test(trimmet)) {
      return { ok: false, feil: { utlopsdato: GYLDIG_DATO_FEIL } };
    }

    // Samme UTC-midnatt-tolkning som Kjop.kjopsdato (registrer-kjop/
    // handlinger.ts) -- en dato-only streng skal ikke forskyves en dag.
    dato = new Date(`${trimmet}T00:00:00.000Z`);
    if (Number.isNaN(dato.getTime())) {
      return { ok: false, feil: { utlopsdato: GYLDIG_DATO_FEIL } };
    }
  }

  try {
    await db.brukerProfil.update({
      where: { brukerId },
      data: { companionTicketUtlopsdato: dato },
    });

    return { ok: true };
  } catch {
    return { ok: false, feil: { generell: GENERELL_FEIL } };
  }
}
