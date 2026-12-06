'use server';

/**
 * Annelis forslag 2026-12-06: server-handling for Mastercard
 * Premium-poengene ("bonuspoeng opptjent siste 12 måneder", brukt til Fly
 * Premium) på Meg, flyttet UT av SaldoForm/lagreMal() -- samme begrunnelse
 * som amex-forbruk-handlinger.ts: feltet skal ha sin EGEN Lagre-knapp i sin
 * egen "Mastercard Premium"-seksjon, ikke dele knapp med Trumf-kroner/
 * Bonuspoeng i dag i SaldoForm (Anneli påpekte at delt knapp gjorde det
 * uklart om feltet faktisk ble lagret). `bruker_id` kommer alltid fra
 * `krevSesjon()` (AD-8), aldri fra klientdata.
 */
import { krevSesjon } from '../../krev-sesjon';
import { db } from '../../db';
import { parserHeltall } from '../../oppsett/tall';

export type LagreMastercardPoengFeil = {
  bonuspoengSiste12Mnd?: string;
  generell?: string;
};

export type LagreMastercardPoengResultat = { ok: true } | { ok: false; feil: LagreMastercardPoengFeil };

const GYLDIG_POENG_FEIL = 'Oppgi et gyldig antall poeng (0 eller mer).';

export async function lagreMastercardPoeng(
  bonuspoengSiste12Mnd: string,
): Promise<LagreMastercardPoengResultat> {
  const sesjon = await krevSesjon();
  const brukerId = sesjon.user.id;

  const poeng = parserHeltall(bonuspoengSiste12Mnd);
  if (poeng === null || poeng < 0) {
    return { ok: false, feil: { bonuspoengSiste12Mnd: GYLDIG_POENG_FEIL } };
  }

  try {
    await db.brukerProfil.update({
      where: { brukerId },
      data: { bonuspoengSiste12Mnd: poeng },
    });

    return { ok: true };
  } catch {
    return { ok: false, feil: { generell: 'Noe gikk feil. Prøv igjen.' } };
  }
}
