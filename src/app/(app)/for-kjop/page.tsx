import { krevSesjon } from '../../krev-sesjon';
import { db } from '../../db';
import { hentAktivSats, KORT_KODE_TIL_SATS_KILDE, TRUMF_SATS_KILDE } from '../../registrer-kjop/sats';
import ForKjopForm from './for-kjop-form';
import type { ForKjopKortInput, ForKjopSatser } from './beregn-visning';

// Samme hardkodet-kode-mønster som (app)/page.tsx' AMEX_ELITE_KODE/
// MASTERCARD_PREMIUM_KODE — kort-satsene slås opp direkte for de to kjente
// kodene, ikke dynamisk per brukerens BrukerKort-rader (samme "tre relevante
// satser"-filosofi som spec-4-2 Code Map beskriver).
const AMEX_ELITE_KODE = 'amex-elite';
const MASTERCARD_PREMIUM_KODE = 'mastercard-premium';

// FR-22 / AR-2 (spec-4-2): `(app)/for-kjop/page.tsx` — full omskriving av
// "Kommer snart"-stubben (Story 1.2). `/for-kjop` ligger INNENFOR
// (app)-rutegruppen — `(app)/layout.tsx` har allerede kjørt
// `krevFullfortOppsett()`, så denne siden trenger bare `krevSesjon()`
// (samme mønster som `(app)/kjop/[id]/page.tsx`, Story 2.6).
export default async function ForKjopSide() {
  const sesjon = await krevSesjon();
  const brukerId = sesjon.user.id;

  const [brukerProfil, brukerKort, butikker, amexSats, mastercardSats, trumfBonusSats, trumfTilEurobonusSats] =
    await Promise.all([
      db.brukerProfil.findUnique({ where: { brukerId } }),
      // Review-triage (Story 4.2, patch 3): `beregnAnbefaltKort`s dokumenterte
      // "først i listen vinner ved uavgjort poengsum"-regel krever en
      // DETERMINISTISK rekkefølge her — Postgres garanterer ingen stabil
      // rekkefølge uten `orderBy`. Sortert på kortnavn, ikke en implisitt
      // DB-rekkefølge som i prinsippet kunne skifte mellom sideinnlastinger.
      db.brukerKort.findMany({
        where: { brukerId },
        include: { kort: true },
        orderBy: { kort: { navn: 'asc' } },
      }),
      db.butikk.findMany({ orderBy: { navn: 'asc' } }),
      hentAktivSats(KORT_KODE_TIL_SATS_KILDE[AMEX_ELITE_KODE], 'KORTPOENG'),
      hentAktivSats(KORT_KODE_TIL_SATS_KILDE[MASTERCARD_PREMIUM_KODE], 'KORTPOENG'),
      // Aldri (spec-4-2 Intent): INGEN Trippel-Trumf her — alltid den
      // vanlige 1 %-satsen (TRUMF_BONUS), ikke TRUMF_BONUS_TRIPPEL.
      hentAktivSats(TRUMF_SATS_KILDE, 'TRUMF_BONUS'),
      hentAktivSats(TRUMF_SATS_KILDE, 'TRUMF_TIL_EUROBONUS'),
    ]);

  const satsPer100KrForKode: Record<string, number | undefined> = {
    [AMEX_ELITE_KODE]: amexSats?.verdi.toNumber(),
    [MASTERCARD_PREMIUM_KODE]: mastercardSats?.verdi.toNumber(),
  };

  // Fail gracefully (skal ikke skje, samme filosofi som (app)/page.tsx sin
  // manglende Trumf-sats-fallback): et kort uten en gyldig sats utelates
  // fra kandidatlisten i stedet for å krasje hele siden.
  const kort: ForKjopKortInput[] = brukerKort
    .map((bk) => {
      const satsPer100Kr = satsPer100KrForKode[bk.kort.kode];
      return satsPer100Kr !== undefined
        ? { kortId: bk.kort.id, navn: bk.kort.navn, kode: bk.kort.kode, satsPer100Kr }
        : null;
    })
    .filter((kandidat): kandidat is ForKjopKortInput => kandidat !== null);

  const trumfSatser: ForKjopSatser | null =
    trumfBonusSats && trumfTilEurobonusSats
      ? {
          trumfBonusSatsPer100Kr: trumfBonusSats.verdi.toNumber(),
          trumfTilEurobonusSatsPoengPerKrone: trumfTilEurobonusSats.verdi.toNumber(),
        }
      : null;

  return (
    <main>
      <h1>Før kjøp</h1>
      <ForKjopForm
        kort={kort}
        butikker={butikker.map((butikk) => ({ navn: butikk.navn, amexGodtas: butikk.amexGodtas }))}
        trumfSatser={trumfSatser}
        trumfKoblet={brukerProfil?.trumfKoblet ?? false}
      />
    </main>
  );
}
