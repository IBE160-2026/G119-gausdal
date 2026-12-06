/**
 * FR-19 / AD-2: ren kjernefunksjon — ingen database, nettverk eller klokke
 * (samme regel som `fly-premium.ts`, håndhevet av `eslint.config.mjs`s
 * domainBoundary-regel). Finner nærmeste Companion Ticket-grense (150 000
 * eller 300 000 kr brukt på Amex) på eller over nåværende forbruk (ved
 * eksakt treff på en grense returneres den grensen med 0 igjen, ikke den
 * neste) og hvor mange øre som gjenstår til den.
 *
 * Grensene er i øre (AD-5-konvensjonen for beløp), samme enhet som
 * `BrukerProfil.amexForbrukOre`/`Kjop.belopOre`. Ikke en `Sats`-rad (AD-4
 * gjelder poeng-per-100kr-rater for kjøpstransaksjoner) — grensene er faste
 * programgrenser fra Amex' Companion Ticket-vilkår, uavhengig av
 * Sats-tabellen, samme filosofi som `fly-premium.ts`s nivåer.
 */
const COMPANION_TICKET_GRENSER_ORE = [150_000_00, 300_000_00] as const;

export type CompanionTicketFremgang = {
  grenseOre: number;
  gjenstaendeOre: number;
};

export function nermesteCompanionTicketGrense(amexForbrukOre: number): CompanionTicketFremgang {
  for (const grense of COMPANION_TICKET_GRENSER_ORE) {
    if (amexForbrukOre <= grense) {
      return { grenseOre: grense, gjenstaendeOre: grense - amexForbrukOre };
    }
  }

  // Over den høyeste grensen: ingenting gjenstår, og grensen som vises er
  // fortsatt den høyeste (ikke en ikke-eksisterende grense over 300 000 kr).
  const hoyesteGrense = COMPANION_TICKET_GRENSER_ORE[COMPANION_TICKET_GRENSER_ORE.length - 1];
  return { grenseOre: hoyesteGrense, gjenstaendeOre: 0 };
}

// Annelis forslag 2026-12-06: ulikt Fly Premium (der nivå 1 er "0+", altså
// alltid oppnådd), er den laveste Companion Ticket-grensen 150 000 kr —
// under den er INGEN billett opptjent ennå, ikke "nivå 0". Brukes til å
// skjule fremgangsteksten/utløpsdato-redigeringen før første grense er nådd.
export function harOpptjentCompanionTicket(amexForbrukOre: number): boolean {
  return amexForbrukOre >= COMPANION_TICKET_GRENSER_ORE[0];
}
