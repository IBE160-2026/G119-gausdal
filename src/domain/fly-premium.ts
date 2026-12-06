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

// Nivå 1-4s STARTpunkter (nivå 1 er "0+", alltid oppnådd) -- til forskjell
// fra FLY_PREMIUM_NIVAER (som bare lister nivå 2-4s grenser, brukt av
// nermesteFlyPremiumNiva over). Brukt av flyPremiumBand under, som (ulikt
// nermesteFlyPremiumNiva) trenger GULVET for nåværende nivå også, ikke bare
// "nærmeste over", for å tegne en progresjonsbar for selve nivået brukeren
// faktisk står i.
const FLY_PREMIUM_NIVA_START = [0, ...FLY_PREMIUM_NIVAER] as const;

export type FlyPremiumBand = {
  // 1-4.
  naverendeNiva: number;
  bandStart: number;
  // Lik bandStart hvis naverendeNiva er nivå 4 (maks, ingen neste nivå).
  bandSlutt: number;
};

// Annelis forslag 2026-12-06: progresjonsbar for Hjem -- viser nåværende
// nivå og fremgang mot neste, ulikt nermesteFlyPremiumNiva (som bare finner
// NESTE nivå, uten gulvet for nåværende).
export function flyPremiumBand(poengSiste12Mnd: number): FlyPremiumBand {
  for (let i = FLY_PREMIUM_NIVA_START.length - 1; i >= 0; i -= 1) {
    if (poengSiste12Mnd >= FLY_PREMIUM_NIVA_START[i]) {
      const erMaksNiva = i === FLY_PREMIUM_NIVA_START.length - 1;
      return {
        naverendeNiva: i + 1,
        bandStart: FLY_PREMIUM_NIVA_START[i],
        bandSlutt: erMaksNiva ? FLY_PREMIUM_NIVA_START[i] : FLY_PREMIUM_NIVA_START[i + 1],
      };
    }
  }

  // Uoppnåelig: FLY_PREMIUM_NIVA_START[0] er 0, og poengSiste12Mnd er alltid
  // >= 0 -- løkken over treffer alltid minst i = 0.
  return { naverendeNiva: 1, bandStart: 0, bandSlutt: FLY_PREMIUM_NIVA_START[1] };
}
