'use server';

/**
 * Annelis forslag 2026-12-06: server-handling for Amex-forbruket på Meg,
 * flyttet UT av SaldoForm/lagreMal() slik at feltet kan vises sammen med
 * Companion Ticket-utløpsdatoen under en egen "American Express"-seksjon
 * (samme ønske om gruppering per kort som begrunner denne utskillingen).
 * Egen, liten handling (samme mønster som companion-ticket-handlinger.ts) i
 * stedet for å endre `oppsett/mal/handlinger.ts`s `lagreMal()`, som også
 * brukes av onboardingen — utskilling der ville økt regresjonsrisikoen på en
 * allerede gjennomgått flyt uten grunn. `bruker_id` kommer alltid fra
 * `krevSesjon()` (AD-8), aldri fra klientdata.
 */
import { krevSesjon } from '../../krev-sesjon';
import { db } from '../../db';
import { parserKronerTilOre } from '../../oppsett/tall';

export type LagreAmexForbrukFeil = {
  amexForbrukOre?: string;
  generell?: string;
};

export type LagreAmexForbrukResultat = { ok: true } | { ok: false; feil: LagreAmexForbrukFeil };

const GYLDIG_BELOP_FEIL = 'Oppgi et gyldig beløp (0 eller mer).';

export async function lagreAmexForbruk(amexForbruk: string): Promise<LagreAmexForbrukResultat> {
  const sesjon = await krevSesjon();
  const brukerId = sesjon.user.id;

  const amexForbrukOre = parserKronerTilOre(amexForbruk);
  if (amexForbrukOre === null || amexForbrukOre < 0) {
    return { ok: false, feil: { amexForbrukOre: GYLDIG_BELOP_FEIL } };
  }

  try {
    await db.brukerProfil.update({
      where: { brukerId },
      data: { amexForbrukOre },
    });

    return { ok: true };
  } catch {
    return { ok: false, feil: { generell: 'Noe gikk feil. Prøv igjen.' } };
  }
}
