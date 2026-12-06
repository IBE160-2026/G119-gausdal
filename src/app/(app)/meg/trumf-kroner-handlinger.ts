'use server';

/**
 * Annelis forslag 2026-12-06: server-handling for Trumf-kroner "siden siste
 * overføring" på Meg, flyttet UT av SaldoForm/lagreMal() -- samme
 * begrunnelse som amex-forbruk-handlinger.ts/mastercard-poeng-handlinger.ts:
 * egen seksjon, egen Lagre-knapp.
 *
 * Feltet skal representere det SAMME tallet Hjems fremdriftsbar allerede
 * viser riktig (restbeløpet under 200-kroners-overføringsgrensen, se
 * domain/trumf.tss beregnOverfortOgVentendeTrumfPoeng) -- ikke den rå,
 * evig voksende startverdien `BrukerProfil.trumfKronerOre` isolert.
 * Registrerte kjøps Trumf-bidrag SLETTES ALDRI (AR-6), så for å få
 * `startverdi + historikk` til fortsatt å stemme med det brukeren oppgir
 * her, må historikken TREKKES FRA det innsendte beløpet når ny startverdi
 * regnes ut -- se handleren under. Dette kan gjøre den lagrede
 * startverdien NEGATIV over tid (historikken vokser, men det innsendte
 * beløpet er alltid under 200 kr) -- det er riktig og forventet, ikke en
 * feil, og er nettopp grunnen til at Hjem/denne handlingen leser/skriver
 * tallet direkte (number), aldri via den strenge, RÅ-brukerinput-rettede
 * parserKronerTilOre-valideringen i den andre retningen (se
 * oppsett/mal/handlinger.tss trumfKroner-felt).
 */
import { krevSesjon } from '../../krev-sesjon';
import { db } from '../../db';
import { parserKronerTilOre } from '../../oppsett/tall';

export type LagreTrumfKronerFeil = {
  trumfKronerOre?: string;
  generell?: string;
};

export type LagreTrumfKronerResultat = { ok: true } | { ok: false; feil: LagreTrumfKronerFeil };

const GYLDIG_BELOP_FEIL = 'Oppgi et gyldig beløp (0 eller mer).';

export async function lagreTrumfKroner(trumfKroner: string): Promise<LagreTrumfKronerResultat> {
  const sesjon = await krevSesjon();
  const brukerId = sesjon.user.id;

  const innsendtOre = parserKronerTilOre(trumfKroner);
  if (innsendtOre === null || innsendtOre < 0) {
    return { ok: false, feil: { trumfKronerOre: GYLDIG_BELOP_FEIL } };
  }

  try {
    const historikkSum = await db.poengtransaksjon.aggregate({
      where: { kilde: 'TRUMF', kjop: { brukerId } },
      _sum: { trumfKronerOre: true },
    });

    const nyStartverdiOre = innsendtOre - (historikkSum._sum.trumfKronerOre ?? 0);

    await db.brukerProfil.update({
      where: { brukerId },
      data: { trumfKronerOre: nyStartverdiOre },
    });

    return { ok: true };
  } catch {
    return { ok: false, feil: { generell: 'Noe gikk feil. Prøv igjen.' } };
  }
}
