/**
 * AR-6 (spec-2-6): delt sats-oppslag, flyttet ut av
 * `registrer-kjop/handlinger.ts` slik at `(app)/kjop/[id]/handlinger.ts`
 * (redigering) kan gjenbruke NØYAKTIG samme oppslag som lagring bruker — de
 * må forbli identiske (spec-2-6 Intent). Ingen `'use server'` her siden
 * filen også eksporterer en konstant (`KORT_KODE_TIL_SATS_KILDE`) —
 * server actions-filer kan bare eksportere async-funksjoner.
 */
import { db } from '../db';

// Sats.kilde-strengene i SATS_SEED (prisma/seed.ts) er ikke identiske med
// Kort.kode/navn ("SAS Amex Elite" vs. "amex-elite"/"Amex Elite") — denne
// mappingen er det eksplisitte oppslaget, samme hardkodet-kode-mønster som
// AMEX_ELITE_KODE/MASTERCARD_PREMIUM_KODE i (app)/page.tsx og
// oppsett/mal/handlinger.ts.
export const KORT_KODE_TIL_SATS_KILDE: Record<string, string> = {
  'amex-elite': 'SAS Amex Elite',
  'mastercard-premium': 'SAS Mastercard Premium',
};

export const TRUMF_SATS_KILDE = 'Trumf';

// "Aktiv" sats = finnes og har ingen sluttdato (AR-4) — `(kilde, poengtype)`
// er den unike nøkkelen Sats-tabellen seedes på (prisma/seed.ts), så dette
// gir alltid høyst én rad.
export async function hentAktivSats(kilde: string, poengtype: string) {
  const sats = await db.sats.findUnique({
    where: { kilde_poengtype: { kilde, poengtype } },
  });

  return sats && sats.gyldigTil === null ? sats : null;
}
