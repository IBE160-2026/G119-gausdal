import { beregnKortpoeng } from './kortpoeng';

/**
 * FR-22 / FR-2 / AR-2 (spec-4-1): ren kjernefunksjon — ingen database,
 * nettverk eller klokke (samme regel som `kortpoeng.ts`/`trumf.ts`,
 * håndhevet av `eslint.config.mjs`s domainBoundary-regel). Kilde-agnostisk:
 * vet ingenting om Amex Elite eller Mastercard Premium spesifikt — `godtas`
 * er alltid et argument satt av kalleren (SK-5/AR-4). FR-23s "Amex godtas i
 * NorgesGruppen/Coop, ellers Mastercard"-regel er et Butikk-oppslag Story
 * 4.2 gjør FØR den kaller denne funksjonen, ikke noe denne funksjonen selv
 * avgjør.
 *
 * Trumf-poeng regnes HELT UENDRET av de eksisterende
 * `beregnTrumfBonusOre`/`beregnTrumfPoeng` (Story 2.3) — denne funksjonen
 * bygger ikke en ny Trumf-vei, bare kort-rangeringen (se spec-4-1 Intent).
 */
// `kortId` må være unik per kalle — garantert i praksis siden kandidatene
// alltid kommer fra brukerens BrukerKort-rader, som er unike per
// (brukerId, kortId) i databasen (Story 1.4s `@@unique`). Funksjonen selv
// vakter ikke mot duplikater (samme "stol på kalleren"-filosofi som resten
// av domain/).
export type KortKandidat = {
  kortId: string;
  satsPer100Kr: number;
  godtas: boolean;
};

export type KortPoengresultat = {
  kortId: string;
  poeng: number;
  godtas: boolean;
};

export type AnbefalingResultat = {
  kort: KortPoengresultat[];
  // `null` når INGEN kandidat godtas (ingen av brukerens kort kan brukes i
  // denne butikken) — ikke forventet i praksis i dagens data (Mastercard
  // Premium er alltid godtatt, FR-23), men funksjonen krasjer ikke hvis en
  // fremtidig kalle sender bare ikke-godtatte kandidater.
  anbefaltKortId: string | null;
};

// FR-2: ett kort i listen -> trivielt "anbefalt" (med mindre det ene kortet
// ikke godtas, da er anbefaltKortId null selv med bare én kandidat). Ved
// uavgjort poengsum mellom flere godtatte kandidater vinner den FØRSTE i
// listen — enkel, deterministisk regel (ingen videre kriterier i v1).
export function beregnAnbefaltKort(
  belopOre: number,
  kortKandidater: KortKandidat[],
): AnbefalingResultat {
  const kort = kortKandidater.map((kandidat) => ({
    kortId: kandidat.kortId,
    poeng: beregnKortpoeng(belopOre, kandidat.satsPer100Kr),
    godtas: kandidat.godtas,
  }));

  let anbefalt: KortPoengresultat | null = null;
  for (const resultat of kort) {
    if (!resultat.godtas) {
      continue;
    }
    if (anbefalt === null || resultat.poeng > anbefalt.poeng) {
      anbefalt = resultat;
    }
  }

  return { kort, anbefaltKortId: anbefalt?.kortId ?? null };
}
