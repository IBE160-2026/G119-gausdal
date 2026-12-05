/**
 * FR-22 / FR-23 / FR-2 / AR-2 (spec-4-2): ren sammenstillingsfunksjon for
 * Før kjøp-skjermen — butikk-oppslag (samme case-insensitive regel som
 * `kjop-validering.ts`, men klientsidig, ingen database her) -> kandidater
 * -> kall til de rene domain-funksjonene (`beregnAnbefaltKort`,
 * `beregnTrumfBonusOre`, `beregnTrumfPoeng`) -> en ferdig visningsstruktur.
 * Ingen duplisert poeng-logikk — bare sammenstilling, samme filosofi som
 * `registrer-kjop/kjop-validering.ts`s `validerOgBeregnKjop` (AR-6), men uten
 * database siden alt her kjøres i klienten på hvert tastetrykk (UX-DR7).
 *
 * Testbar helt uten DOM/React (ren input -> output), siden prosjektet ikke
 * har `@testing-library/react` — se tests/for-kjop-beregn-visning.test.ts.
 */
import { beregnAnbefaltKort, type KortKandidat } from '../../../domain/anbefaling';
import { beregnTrumfBonusOre, beregnTrumfPoeng } from '../../../domain/trumf';
import { parserKronerTilOre } from '../../oppsett/tall';
import { formaterTall } from '../../norsk-format';

// Samme hardkodet-kode-mønster som KORT_KODE_TIL_SATS_KILDE
// (registrer-kjop/sats.ts) og AMEX_ELITE_KODE i (app)/page.tsx — FR-23s
// "Amex godtas i NorgesGruppen/Coop, ellers Mastercard"-regel avgjøres her
// per kort-kode, ikke noe domain/anbefaling.ts selv vet noe om (den tar
// `godtas` som rent argument).
const AMEX_ELITE_KODE = 'amex-elite';

// UX-DR12: rolig tom-tilstand-tekst, ingen feilmelding. Eksportert slik at
// den kan gjenbrukes/sammenlignes direkte i tester uten å duplisere strengen.
export const TOM_TILSTAND_TEKST = 'Skriv inn butikk og beløp for å se en anbefaling.';

// Review-triage (Story 4.2, patch 1): epics.md's AC for Story 4.1 krever
// eksplisitt at "årsaken følger med" når Trumf-poeng er 0 — to ulike,
// gjensidig utelukkende årsaker, altså to forskjellige tekster. Eksportert
// av samme grunn som TOM_TILSTAND_TEKST (testbare uten duplikerte
// streng-literaler i både denne filen og testene).
export const BUTIKK_IKKE_STOTTET_FORKLARING = 'Denne butikken gir ikke Trumf-poeng i appen ennå.';
export const TRUMF_IKKE_KOBLET_FORKLARING = 'Du har ikke koblet Trumf til EuroBonus.';

export type ForKjopKortInput = {
  kortId: string;
  navn: string;
  // Kort.kode (f.eks. "amex-elite"/"mastercard-premium") — styrer FR-23s
  // godtas-regel under, ikke bare et visningsfelt.
  kode: string;
  satsPer100Kr: number;
};

export type ForKjopButikkInput = {
  navn: string;
  amexGodtas: boolean;
};

// `null` når en av Trumf-satsene uventet mangler (skal ikke skje, samme
// "fail gracefully"-filosofi som (app)/page.tsx) — behandles likt en butikk
// utenfor de ni: ingen Trumf-del regnes, ingen "ca.".
export type ForKjopSatser = {
  trumfBonusSatsPer100Kr: number;
  trumfTilEurobonusSatsPoengPerKrone: number;
};

export type ForKjopKortVisning = {
  kortId: string;
  navn: string;
  kortpoeng: number;
  trumfPoeng: number;
  // Styrer KUN "ca."-prefikset (UX-DR9/UX-DR14) — basert ALENE på butikk-/
  // sats-oppslaget, ikke på `trumfKoblet`. Selve forklaringsteksten når
  // Trumf-poeng er 0 ligger i `trumfForklaring` under (patch 1), IKKE i
  // dette flagget — en bruker som ikke har koblet Trumf i en faktisk
  // Trumf-butikk skal se riktig forklaring, ikke den misvisende
  // "butikken er utenfor de ni"-teksten.
  trumfStottet: boolean;
  // `null` når Trumf-poeng faktisk er > 0 (ingenting å forklare), ellers
  // hvilken av de to gjensidig utelukkende årsakene som gjelder (review-
  // triage patch 1, epics.md Story 4.1-AC: "årsaken følger med").
  trumfForklaring: string | null;
  godtas: boolean;
  // "Anbefalt"-merkelapp (DESIGN.md) — ALDRI sann når det bare finnes ett
  // kandidatkort (FR-2: ingenting å sammenligne med), selv om det ene
  // kortet er `anbefaltKortId`.
  anbefalt: boolean;
};

export type ForKjopVisning = {
  // Sann når beløpet er tomt/ugyldig/0, ELLER butikknavnet er tomt
  // (review-triage patch 2) — ingen anbefalingskort skal vises, bare den
  // rolige teksten i `skjermleserTekst`.
  tomTilstand: boolean;
  kort: ForKjopKortVisning[];
  // UX-DR13: aria-live="polite"-tekst som til enhver tid beskriver
  // gjeldende anbefaling i klartekst (eller tom-tilstand-teksten).
  skjermleserTekst: string;
  // Review-triage (Story 4.2, patch 5): butikkens KANONISKE navn når den
  // finnes i `butikker`-listen (uansett hvilken store/små bokstaver
  // brukeren skrev inn), ellers brukerens rå, trimmede fritekst. Brukes av
  // Anbefalingskorts "Godtas i {butikk}."-forklaring i stedet for den rå
  // input-strengen, slik at f.eks. "kiwi" vises som "KIWI".
  butikkNavnVisning: string;
};

function finnButikkMatch(
  butikker: ForKjopButikkInput[],
  trimmetButikkNavn: string,
): ForKjopButikkInput | undefined {
  if (trimmetButikkNavn === '') {
    return undefined;
  }
  // Samme case-insensitive match som kjop-validering.ts' server-side
  // `db.butikk.findFirst({ where: { navn: { equals, mode: 'insensitive' } } })`,
  // men klientsidig mot den medsendte listen — ingen database her (Boundaries).
  return butikker.find((butikk) => butikk.navn.toLowerCase() === trimmetButikkNavn.toLowerCase());
}

// FR-23: "Amex godtas i NorgesGruppen/Coop, ellers Mastercard" — en butikk
// utenfor de ni (eller ikke funnet) gir `amexGodtas: false` i oppslaget
// over, så Amex-kortet ender opp `godtas: false` helt naturlig. Alle andre
// kortkoder (i dag bare Mastercard Premium) godtas alltid, uansett butikk.
function beregnGodtasForKort(kode: string, amexGodtas: boolean): boolean {
  return kode === AMEX_ELITE_KODE ? amexGodtas : true;
}

// Review-triage (Story 4.2, patch 1): hvilken forklaring (om noen) som
// gjelder for Trumf-raden. `trumfPoeng > 0` betyr alltid at satsen faktisk
// ble brukt og poengene regnet — ingenting å forklare uansett de to andre
// flaggene. `trumfPoeng === 0` har to gjensidig utelukkende årsaker (butikk
// utenfor de ni ELLER Trumf ikke koblet) — eller ingen årsak i det hele
// tatt (et genuint lavt beløp som ruler ned til 0 i en faktisk støttet,
// koblet butikk, samme som Poengfordeling allerede godtar uten forklaring).
function beregnTrumfForklaring(
  trumfPoeng: number,
  butikkStottet: boolean,
  trumfKoblet: boolean,
): string | null {
  if (trumfPoeng > 0) {
    return null;
  }
  if (!butikkStottet) {
    return BUTIKK_IKKE_STOTTET_FORKLARING;
  }
  if (!trumfKoblet) {
    return TRUMF_IKKE_KOBLET_FORKLARING;
  }
  return null;
}

export function beregnForKjopVisning(
  belopTekst: string,
  butikkNavn: string,
  kortListe: ForKjopKortInput[],
  butikker: ForKjopButikkInput[],
  trumfSatser: ForKjopSatser | null,
  trumfKoblet: boolean,
): ForKjopVisning {
  const belopOre = parserKronerTilOre(belopTekst);
  const trimmetButikkNavn = butikkNavn.trim();

  // UX-DR12 / review-triage patch 2: tomt/ugyldig/0-beløp ELLER tomt
  // butikknavn (f.eks. "Annen butikk" valgt uten at noe er skrevet inn)
  // gir samme rolige tom tilstand — ingen feilmelding, ingen
  // anbefalingskort, og ingen knekt "Godtas i ."-setning.
  if (belopOre === null || belopOre === 0 || trimmetButikkNavn === '') {
    return {
      tomTilstand: true,
      kort: [],
      skjermleserTekst: TOM_TILSTAND_TEKST,
      butikkNavnVisning: trimmetButikkNavn,
    };
  }

  const butikkMatch = finnButikkMatch(butikker, trimmetButikkNavn);
  const erTrumfButikk = butikkMatch !== undefined;
  // Boundaries: ikke funnet (fritekst utenfor de ni) -> amexGodtas alltid
  // false, samme som erTrumfButikk.
  const amexGodtas = butikkMatch ? butikkMatch.amexGodtas : false;
  // Patch 5: kanonisk navn når butikken finnes, ellers brukerens egen
  // (trimmede) skrivemåte for en genuint ukjent butikk.
  const butikkNavnVisning = butikkMatch ? butikkMatch.navn : trimmetButikkNavn;

  const kandidater: KortKandidat[] = kortListe.map((kort) => ({
    kortId: kort.kortId,
    satsPer100Kr: kort.satsPer100Kr,
    godtas: beregnGodtasForKort(kort.kode, amexGodtas),
  }));

  const resultat = beregnAnbefaltKort(belopOre, kandidater);

  // `trumfStottet`/`butikkStottet` avgjøres ALENE av butikk-/sats-oppslaget
  // — `trumfKoblet` styrer bare om poengene faktisk regnes med (under) og
  // hvilken av de to forklaringene som vises (`beregnTrumfForklaring`).
  const butikkStottet = erTrumfButikk && trumfSatser !== null;

  let trumfPoeng = 0;
  if (butikkStottet && trumfKoblet && trumfSatser) {
    const trumfKronerOre = beregnTrumfBonusOre(belopOre, trumfSatser.trumfBonusSatsPer100Kr, true);
    trumfPoeng = beregnTrumfPoeng(trumfKronerOre, trumfSatser.trumfTilEurobonusSatsPoengPerKrone);
  }

  const trumfForklaring = beregnTrumfForklaring(trumfPoeng, butikkStottet, trumfKoblet);

  // FR-2: "Anbefalt"-merkelappen krever minst to kandidater å sammenligne —
  // ett enkelt kort er trivielt "anbefalt" uten noe å sammenligne med.
  const flereKandidater = kortListe.length > 1;

  const kort: ForKjopKortVisning[] = resultat.kort.map((kortresultat) => ({
    kortId: kortresultat.kortId,
    navn: kortListe.find((k) => k.kortId === kortresultat.kortId)?.navn ?? '',
    kortpoeng: kortresultat.poeng,
    trumfPoeng,
    trumfStottet: butikkStottet,
    trumfForklaring,
    godtas: kortresultat.godtas,
    anbefalt: flereKandidater && kortresultat.kortId === resultat.anbefaltKortId,
  }));

  // UX-DR13: samme ordlyd som AC-eksempelet — "{navn} anbefales med {sum}
  // poeng." for det anbefalte kortet, "{navn} gir {sum} poeng." for de
  // andre. `anbefalt` er allerede FR-2-korrekt (aldri sann med ett kort),
  // så ordlyden faller naturlig tilbake til "gir" i det tilfellet.
  const skjermleserTekst =
    kort.length === 0
      ? TOM_TILSTAND_TEKST
      : kort
          .map((k) => {
            const sum = formaterTall(k.kortpoeng + k.trumfPoeng);
            return k.anbefalt ? `${k.navn} anbefales med ${sum} poeng.` : `${k.navn} gir ${sum} poeng.`;
          })
          .join(' ');

  return { tomTilstand: false, kort, skjermleserTekst, butikkNavnVisning };
}
