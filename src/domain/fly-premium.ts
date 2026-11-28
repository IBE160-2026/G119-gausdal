/**
 * FR-20 / AD-2: ren kjernefunksjon — ingen database, nettverk eller klokke
 * (samme regel som `hello.ts`, håndhevet av `eslint.config.mjs`s
 * domainBoundary-regel). Finner nærmeste Fly Premium-nivå på eller over
 * nåværende poengsum (ved eksakt treff på et nivå returneres det nivået med
 * 0 igjen, ikke det neste) av de faste, PRD-angitte nivåene, og hvor mange
 * poeng som gjenstår til det.
 *
 * Dette er IKKE en `Sats`-rad (AD-4 gjelder poeng-per-100kr-rater for
 * kjøpstransaksjoner, Epic 2s ansvar) — nivåene her er faste programnivåer
 * uavhengig av Sats-tabellen. Se spec-1-6 Code Map for begrunnelsen.
 */
const FLY_PREMIUM_NIVAER = [75000, 125000, 200000] as const;

export type FlyPremiumNiva = {
  niva: number;
  gjenstaende: number;
};

export function nermesteFlyPremiumNiva(poengSiste12Mnd: number): FlyPremiumNiva {
  for (const niva of FLY_PREMIUM_NIVAER) {
    if (poengSiste12Mnd <= niva) {
      return { niva, gjenstaende: niva - poengSiste12Mnd };
    }
  }

  // Over det høyeste nivået: ingenting gjenstår, og nivået som vises er
  // fortsatt det høyeste (ikke et ikke-eksisterende nivå over 200 000).
  const hoyesteNiva = FLY_PREMIUM_NIVAER[FLY_PREMIUM_NIVAER.length - 1];
  return { niva: hoyesteNiva, gjenstaende: 0 };
}
