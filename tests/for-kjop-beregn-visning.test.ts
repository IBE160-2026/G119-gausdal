import { describe, expect, it } from 'vitest';
import {
  beregnForKjopVisning,
  BUTIKK_IKKE_STOTTET_FORKLARING,
  TOM_TILSTAND_TEKST,
  TRUMF_IKKE_KOBLET_FORKLARING,
  type ForKjopButikkInput,
  type ForKjopKortInput,
  type ForKjopSatser,
} from '../src/app/(app)/for-kjop/beregn-visning';

const AMEX_ELITE: ForKjopKortInput = {
  kortId: 'amex',
  navn: 'Amex Elite',
  kode: 'amex-elite',
  satsPer100Kr: 20,
};

const MASTERCARD_PREMIUM: ForKjopKortInput = {
  kortId: 'mc',
  navn: 'Mastercard Premium',
  kode: 'mastercard-premium',
  satsPer100Kr: 15,
};

const BUTIKKER: ForKjopButikkInput[] = [
  { navn: 'KIWI', amexGodtas: true },
  { navn: 'MENY', amexGodtas: true },
];

const TRUMF_SATSER: ForKjopSatser = {
  trumfBonusSatsPer100Kr: 1,
  trumfTilEurobonusSatsPoengPerKrone: 13.5,
};

// FR-22 / FR-23 / FR-2 / AR-2 (spec-4-2): testene navngis med kravet/
// scenarioet de dekker, samme mønster som tests/domain/anbefaling.test.ts.
// Review-triage (2026-12-05, 3 reviewere): patch 1 (trumfForklaring-feltet),
// patch 2 (tom butikknavn -> tom tilstand), patch 5 (butikkNavnVisning),
// patch 9 (amexGodtas: false på en FUNNET butikk) er lagt til/oppdatert her.
describe('beregnForKjopVisning (spec-4-2)', () => {
  it('AC-eksempelet: 800 kr, KIWI, begge kort -> Amex Elite 268 poeng «Anbefalt», Mastercard 228 poeng, begge "ca. 108"', () => {
    const visning = beregnForKjopVisning(
      '800',
      'KIWI',
      [AMEX_ELITE, MASTERCARD_PREMIUM],
      BUTIKKER,
      TRUMF_SATSER,
      true,
    );

    expect(visning.tomTilstand).toBe(false);
    expect(visning.butikkNavnVisning).toBe('KIWI');
    expect(visning.kort).toEqual([
      {
        kortId: 'amex',
        navn: 'Amex Elite',
        kortpoeng: 160,
        trumfPoeng: 108,
        trumfStottet: true,
        trumfForklaring: null,
        godtas: true,
        anbefalt: true,
      },
      {
        kortId: 'mc',
        navn: 'Mastercard Premium',
        kortpoeng: 120,
        trumfPoeng: 108,
        trumfStottet: true,
        trumfForklaring: null,
        godtas: true,
        anbefalt: false,
      },
    ]);
    expect(visning.skjermleserTekst).toBe(
      'Amex Elite anbefales med 268 poeng. Mastercard Premium gir 228 poeng.',
    );
  });

  it('FR-23: fritekst-butikk utenfor de ni -> Amex godtas ikke, Mastercard anbefales, Trumf 0 med "butikk utenfor de ni"-forklaring', () => {
    const visning = beregnForKjopVisning(
      '800',
      'En butikk utenfor de ni',
      [AMEX_ELITE, MASTERCARD_PREMIUM],
      BUTIKKER,
      TRUMF_SATSER,
      true,
    );

    const amex = visning.kort.find((k) => k.kortId === 'amex');
    const mc = visning.kort.find((k) => k.kortId === 'mc');

    expect(amex).toEqual({
      kortId: 'amex',
      navn: 'Amex Elite',
      kortpoeng: 160,
      trumfPoeng: 0,
      trumfStottet: false,
      trumfForklaring: BUTIKK_IKKE_STOTTET_FORKLARING,
      godtas: false,
      anbefalt: false,
    });
    expect(mc).toEqual({
      kortId: 'mc',
      navn: 'Mastercard Premium',
      kortpoeng: 120,
      trumfPoeng: 0,
      trumfStottet: false,
      trumfForklaring: BUTIKK_IKKE_STOTTET_FORKLARING,
      godtas: true,
      anbefalt: true,
    });
  });

  it('FR-2: bare ett kort (Amex Elite) -> vises uten "Anbefalt"-merkelapp, selv om kortet anbefales trivielt', () => {
    const visning = beregnForKjopVisning('800', 'KIWI', [AMEX_ELITE], BUTIKKER, TRUMF_SATSER, true);

    expect(visning.kort).toEqual([
      {
        kortId: 'amex',
        navn: 'Amex Elite',
        kortpoeng: 160,
        trumfPoeng: 108,
        trumfStottet: true,
        trumfForklaring: null,
        godtas: true,
        anbefalt: false,
      },
    ]);
    expect(visning.skjermleserTekst).toBe('Amex Elite gir 268 poeng.');
  });

  // Review-triage patch 1 (epics.md Story 4.1-AC: "årsaken følger med"):
  // trumfKoblet: false i en butikk som FAKTISK er en av de ni skal gi
  // TRUMF_IKKE_KOBLET_FORKLARING, ALDRI den misvisende
  // BUTIKK_IKKE_STOTTET_FORKLARING.
  it('Trumf ikke koblet (trumfKoblet: false) i en faktisk Trumf-butikk: Trumf-poeng 0, ingen "ca.", og riktig forklaring ("ikke koblet", IKKE "utenfor de ni")', () => {
    const visning = beregnForKjopVisning(
      '800',
      'KIWI',
      [AMEX_ELITE, MASTERCARD_PREMIUM],
      BUTIKKER,
      TRUMF_SATSER,
      false,
    );

    expect(visning.kort.every((k) => k.trumfPoeng === 0)).toBe(true);
    expect(visning.kort.every((k) => k.trumfStottet === true)).toBe(true);
    expect(visning.kort.every((k) => k.trumfForklaring === TRUMF_IKKE_KOBLET_FORKLARING)).toBe(true);
  });

  it('butikk utenfor de ni (uansett trumfKoblet) -> trumfStottet false, BUTIKK_IKKE_STOTTET_FORKLARING vises', () => {
    const visning = beregnForKjopVisning(
      '800',
      'Utenfor de ni',
      [AMEX_ELITE, MASTERCARD_PREMIUM],
      BUTIKKER,
      TRUMF_SATSER,
      true,
    );

    expect(visning.kort.every((k) => k.trumfStottet === false)).toBe(true);
    expect(visning.kort.every((k) => k.trumfPoeng === 0)).toBe(true);
    expect(visning.kort.every((k) => k.trumfForklaring === BUTIKK_IKKE_STOTTET_FORKLARING)).toBe(true);
  });

  it('manglende Trumf-satser (skal ikke skje) -> trumfStottet false, trumfPoeng 0, BUTIKK_IKKE_STOTTET_FORKLARING (fail gracefully), krasjer ikke', () => {
    const visning = beregnForKjopVisning(
      '800',
      'KIWI',
      [AMEX_ELITE, MASTERCARD_PREMIUM],
      BUTIKKER,
      null,
      true,
    );

    expect(visning.kort.every((k) => k.trumfStottet === false)).toBe(true);
    expect(visning.kort.every((k) => k.trumfPoeng === 0)).toBe(true);
    expect(visning.kort.every((k) => k.trumfForklaring === BUTIKK_IKKE_STOTTET_FORKLARING)).toBe(true);
  });

  // Genuint lavt beløp som ruler ned til 0 Trumf-poeng i en faktisk
  // støttet OG koblet butikk -> INGEN forklaring (samme som Poengfordeling
  // allerede godtar uten forklaring for et legitimt 0-resultat).
  it('et lavt beløp som ruler ned til 0 Trumf-poeng i en støttet, koblet butikk -> ingen trumfForklaring', () => {
    const visning = beregnForKjopVisning('1', 'KIWI', [AMEX_ELITE], BUTIKKER, TRUMF_SATSER, true);

    const amex = visning.kort[0];
    expect(amex.trumfPoeng).toBe(0);
    expect(amex.trumfStottet).toBe(true);
    expect(amex.trumfForklaring).toBeNull();
  });

  it('tomt beløp -> tom tilstand, ingen kort, rolig tekst', () => {
    const visning = beregnForKjopVisning('', 'KIWI', [AMEX_ELITE, MASTERCARD_PREMIUM], BUTIKKER, TRUMF_SATSER, true);

    expect(visning).toEqual({
      tomTilstand: true,
      kort: [],
      skjermleserTekst: TOM_TILSTAND_TEKST,
      butikkNavnVisning: 'KIWI',
    });
  });

  it('beløp 0 -> tom tilstand, samme som tomt beløp', () => {
    const visning = beregnForKjopVisning('0', 'KIWI', [AMEX_ELITE, MASTERCARD_PREMIUM], BUTIKKER, TRUMF_SATSER, true);

    expect(visning.tomTilstand).toBe(true);
    expect(visning.kort).toEqual([]);
  });

  it('ugyldig beløp (ikke-numerisk) -> tom tilstand, ingen feilmelding', () => {
    const visning = beregnForKjopVisning(
      'abc',
      'KIWI',
      [AMEX_ELITE, MASTERCARD_PREMIUM],
      BUTIKKER,
      TRUMF_SATSER,
      true,
    );

    expect(visning.tomTilstand).toBe(true);
  });

  // Review-triage patch 2 (blind-hunter): "Annen butikk" valgt uten at
  // noe er skrevet i fritekstfeltet, men med et GYLDIG beløp — skal gi tom
  // tilstand, IKKE en knekt "Godtas i ."-setning.
  it('gyldig beløp men tomt butikknavn ("Annen butikk" uten fritekst) -> tom tilstand, ingen knekt "Godtas i ."-setning', () => {
    const visning = beregnForKjopVisning('800', '', [AMEX_ELITE, MASTERCARD_PREMIUM], BUTIKKER, TRUMF_SATSER, true);

    expect(visning.tomTilstand).toBe(true);
    expect(visning.kort).toEqual([]);
    expect(visning.skjermleserTekst).toBe(TOM_TILSTAND_TEKST);
  });

  it('gyldig beløp men butikknavn er bare mellomrom -> tom tilstand (trimmes til tomt)', () => {
    const visning = beregnForKjopVisning('800', '   ', [AMEX_ELITE], BUTIKKER, TRUMF_SATSER, true);

    expect(visning.tomTilstand).toBe(true);
  });

  it('skjermleser-teksten oppdateres med riktig anbefaling når butikken endres til en utenfor de ni', () => {
    const visning = beregnForKjopVisning(
      '800',
      'Utenfor de ni',
      [AMEX_ELITE, MASTERCARD_PREMIUM],
      BUTIKKER,
      TRUMF_SATSER,
      true,
    );

    expect(visning.skjermleserTekst).toBe('Amex Elite gir 160 poeng. Mastercard Premium anbefales med 120 poeng.');
  });

  // Review-triage patch 5 (edge-case-hunter): "kiwi" (små bokstaver) skal
  // vises med butikkens KANONISKE skrivemåte ("KIWI"), ikke brukerens rå
  // fritekst, selv om selve poeng-matchen (case-insensitiv) er riktig.
  it('patch 5: case-insensitiv fritekst ("kiwi") -> butikkNavnVisning er butikkens kanoniske navn ("KIWI")', () => {
    const visning = beregnForKjopVisning('800', 'kiwi', [AMEX_ELITE], BUTIKKER, TRUMF_SATSER, true);

    expect(visning.butikkNavnVisning).toBe('KIWI');
  });

  it('patch 5: en genuint ukjent butikk -> butikkNavnVisning er brukerens egen (trimmede) skrivemåte', () => {
    const visning = beregnForKjopVisning('800', '  Min Lille Butikk  ', [AMEX_ELITE], BUTIKKER, TRUMF_SATSER, true);

    expect(visning.butikkNavnVisning).toBe('Min Lille Butikk');
  });

  // Review-triage patch 9 (verification-gap): en FUNNET butikk med
  // amexGodtas: false (typen tillater det, dagens seed-data gjør det
  // ikke) — Amex skal IKKE godtas, Mastercard skal fortsatt godtas.
  it('patch 9: en funnet butikk med amexGodtas: false -> Amex godtas ikke, Mastercard godtas fortsatt', () => {
    const butikkerMedAvvik: ForKjopButikkInput[] = [{ navn: 'Fiktiv', amexGodtas: false }];

    const visning = beregnForKjopVisning(
      '800',
      'Fiktiv',
      [AMEX_ELITE, MASTERCARD_PREMIUM],
      butikkerMedAvvik,
      TRUMF_SATSER,
      true,
    );

    const amex = visning.kort.find((k) => k.kortId === 'amex');
    const mc = visning.kort.find((k) => k.kortId === 'mc');

    expect(amex?.godtas).toBe(false);
    expect(mc?.godtas).toBe(true);
    expect(visning.butikkNavnVisning).toBe('Fiktiv');
    // Butikken ER funnet (en av de ni, bare med amexGodtas: false) -> Trumf
    // skal fortsatt regnes (ikke forveksles med "utenfor de ni").
    expect(amex?.trumfStottet).toBe(true);
  });
});
