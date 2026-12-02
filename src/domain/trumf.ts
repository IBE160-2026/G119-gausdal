/**
 * FR-12 / FR-14 / AR-2 / AR-5 / NFR-8: rene kjernefunksjoner — ingen
 * database, nettverk eller klokke (samme regel som `kortpoeng.ts`,
 * håndhevet av `eslint.config.mjs`s domainBoundary-regel). Kilde-agnostiske:
 * ingen hardkodet 1 %/3 %/13,5 — satsen er alltid et argument (SK-5/AR-4).
 * Alle tre runder NED (`Math.floor`), aldri opp — appen skal aldri
 * overestimere (NFR-8).
 *
 * Formlene er bekreftet mot alle 15 testradene i docs/vedlegg-satser.md
 * (Trumf-kroner- og Trumf-poeng-kolonnene). Satsene selv er fortsatt
 * `[VERIFISER]` mot offisiell kilde (Story 2.1s `Sats.verifisertDato`),
 * ikke noe disse funksjonene tar stilling til.
 */

// FR-12: datoen tas som argument, ikke lest fra klokken — en torsdag er
// getDay() === 4 (JS: 0 = søndag ... 6 = lørdag) i den tidssonen Node-
// prosessen selv kjører i (containeren kjører UTC, bekreftet i denne
// sesjonen — en dato-only ISO-streng som "2026-12-03" parses da som UTC
// midnatt og faller på samme kalenderdag lokalt, uten forskyvning).
//
// Merk: en torsdag alene er NØDVENDIG, men ikke TILSTREKKELIG for
// Trippel-Trumf-satsen — Trippel-Trumf kommer bare ca. hver 3.–4. uke, ikke
// hver torsdag (docs/vedlegg-satser.md). Kalleren må kombinere `erTorsdag()`
// med brukerens egen avkrysning før den velger TRUMF_BONUS_TRIPPEL-satsen.
export function erTorsdag(dato: Date): boolean {
  return dato.getDay() === 4;
}

// FR-14: Trumf-bonus i øre. `erTrumfButikk` avgjøres av kalleren (et
// Butikk-oppslag) — funksjonen selv trenger ikke "si hvorfor" den
// returnerer 0 når butikken ikke er blant de ni, siden kalleren allerede
// vet hvorfor den sendte `false` (se spec-2-3 Intent).
export function beregnTrumfBonusOre(
  belopOre: number,
  satsPer100Kr: number,
  erTrumfButikk: boolean,
): number {
  if (!erTrumfButikk) {
    return 0;
  }

  return Math.floor((belopOre * satsPer100Kr) / 100);
}

// FR-14 / AD-5: EuroBonus-poeng fra opptjente Trumf-kroner (lagret i øre).
export function beregnTrumfPoeng(trumfKronerOre: number, satsPoengPerKrone: number): number {
  return Math.floor((trumfKronerOre * satsPoengPerKrone) / 100);
}
