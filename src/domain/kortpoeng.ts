/**
 * FR-13 / AR-2 / AR-5: ren kjernefunksjon — ingen database, nettverk eller
 * klokke (samme regel som `hello.ts`/`fly-premium.ts`, håndhevet av
 * `eslint.config.mjs`s domainBoundary-regel). Kilde-agnostisk: vet
 * ingenting om Amex Elite eller Mastercard Premium spesifikt — tar satsen
 * (poeng per 100 kr) som argument, i tråd med SK-5/AR-4 (satser er data,
 * ikke kode). NOK-/butikk-filtrering er en skjema-bekymring (Story 2.4),
 * ikke noe denne funksjonen selv håndterer.
 *
 * Formelen (ikke satsene selv) er bekreftet mot alle 15 testradene i
 * docs/vedlegg-satser.md (AR-5): beløp i øre × sats per 100 kr ÷ 10 000,
 * rundet NED til hele poeng (NFR-8: appen overestimerer aldri). Satsene
 * (20/15/...) er fortsatt `[VERIFISER]` mot offisiell kilde — se Story 2.1s
 * `Sats.verifisertDato`, ikke noe denne funksjonen selv tar stilling til.
 */
export function beregnKortpoeng(belopOre: number, satsPer100Kr: number): number {
  return Math.floor((belopOre * satsPer100Kr) / 10000);
}
