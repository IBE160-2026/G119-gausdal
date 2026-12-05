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

// FR-5 / FR-17 / AR-5 / NFR-8 (spec-3-1): skiller Trumf-poeng som faktisk er OVERFØRT
// til EuroBonus fra de som bare VENTER (under neste hele overføringsgrense). `trumfKoblet`
// usann -> begge 0, uansett de andre argumentene -- Trumf-poeng skal da ikke regnes med
// som overført ELLER ventende i det hele tatt (FR-5), ikke bare "0 fordi ingenting er
// opptjent". `overforingsgrenseOre` (200 Trumf-kroner = 20 000 øre i dagens data, se
// docs/verifiseringsliste.md punkt 4) er alltid et argument, ALDRI hardkodet her --
// samme SK-5/AR-4-regel som `satsPoengPerKrone` allerede følger: denne grensen er en del
// av samme usikre/kilde-krevende tall som selve 13,5-satsen, ikke en fast domain-fakta
// som `erTorsdag()`s ukedag-sjekk. Begge delresultat rundes NED hver for seg (aldri
// overestimer, NFR-8) -- summen av de to kan derfor være opp til 1 poeng lavere enn
// `beregnTrumfPoeng(trumfKronerOpptjentOre, satsPoengPerKrone)` ville gitt i ett steg,
// et akseptert avrundingstap identisk med hvordan kort- og Trumf-poeng allerede rundes
// separat per kilde (AR-5).
export type OverfortOgVentendeTrumfPoeng = {
  overfortPoeng: number;
  ventendePoeng: number;
  // Restbeløpet (i øre) under neste hele overføringsgrense -- samme tall
  // `ventendePoeng` er regnet FRA, videreformidlet uendret slik at en
  // kaller kan vise det rå Trumf-krone-beløpet i tillegg til poeng-
  // estimatet (Hjems fremdriftsbar, se Fremdriftsbar). 0 når `trumfKoblet`
  // er usann, samme filosofi som de to andre feltene.
  ventendeKronerOre: number;
};

export function beregnOverfortOgVentendeTrumfPoeng(
  trumfKronerOpptjentOre: number,
  overforingsgrenseOre: number,
  satsPoengPerKrone: number,
  trumfKoblet: boolean,
): OverfortOgVentendeTrumfPoeng {
  if (!trumfKoblet) {
    return { overfortPoeng: 0, ventendePoeng: 0, ventendeKronerOre: 0 };
  }

  const overfortKronerOre =
    Math.floor(trumfKronerOpptjentOre / overforingsgrenseOre) * overforingsgrenseOre;
  const ventendeKronerOre = trumfKronerOpptjentOre - overfortKronerOre;

  return {
    overfortPoeng: beregnTrumfPoeng(overfortKronerOre, satsPoengPerKrone),
    ventendePoeng: beregnTrumfPoeng(ventendeKronerOre, satsPoengPerKrone),
    ventendeKronerOre,
  };
}
