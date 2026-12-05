import { describe, expect, it } from 'vitest';
import { SATS_SEED, BUTIKK_SEED, TESTKJOP_SEED } from '../prisma/seed';

// Story 2.1-review: `gyldigFra` for alle fem satsene er 2026-11-17 (datoen
// skjermbildene/kontrollene i docs/vedlegg-satser.md er fra) — se
// SATS_GYLDIG_FRA i prisma/seed.ts.
const FORVENTET_GYLDIG_FRA = new Date('2026-11-17T00:00:00.000Z');

// Story 2.1 (FR-15, FR-23): importerer SATS_SEED/BUTIKK_SEED direkte (ingen
// database) og sjekker verdiene mot testtabellen i docs/vedlegg-satser.md
// («Satser fra product brief» og «Trumf») og de ni Trumf-butikkene i
// docs/verifiseringsliste.md punkt 6.
describe('SATS_SEED (FR-15)', () => {
  it('har nøyaktig seks satser', () => {
    expect(SATS_SEED).toHaveLength(6);
  });

  it('Amex Elite: 20 poeng per 100 kr, kortpoeng', () => {
    const sats = SATS_SEED.find((s) => s.kilde === 'SAS Amex Elite');
    expect(sats?.poengtype).toBe('KORTPOENG');
    expect(sats?.verdi.toString()).toBe('20');
    // docs/verifiseringsliste.md punkt 2: americanexpress.com/no (SAS Elite)
    // er den oppgitte kontroll-url-en for denne satsen.
    expect(sats?.kildeUrl).toBe('https://www.americanexpress.com/no');
    expect(sats?.gyldigFra).toEqual(FORVENTET_GYLDIG_FRA);
  });

  it('Mastercard Premium: 15 poeng per 100 kr i NOK, kortpoeng', () => {
    const sats = SATS_SEED.find((s) => s.kilde === 'SAS Mastercard Premium');
    expect(sats?.poengtype).toBe('KORTPOENG');
    expect(sats?.verdi.toString()).toBe('15');
    expect(sats?.kildeUrl).toBe('https://www.saseurobonusmastercard.no');
    expect(sats?.gyldigFra).toEqual(FORVENTET_GYLDIG_FRA);
  });

  it('Trumf-bonus: 1 % (en Trumf-krone per 100 kr)', () => {
    const sats = SATS_SEED.find((s) => s.kilde === 'Trumf' && s.poengtype === 'TRUMF_BONUS');
    expect(sats?.verdi.toString()).toBe('1');
    expect(sats?.kildeUrl).toBe('https://www.trumf.no');
    expect(sats?.gyldigFra).toEqual(FORVENTET_GYLDIG_FRA);
  });

  it('Trippel-Trumf: 3 %', () => {
    const sats = SATS_SEED.find(
      (s) => s.kilde === 'Trumf' && s.poengtype === 'TRUMF_BONUS_TRIPPEL',
    );
    expect(sats?.verdi.toString()).toBe('3');
    expect(sats?.kildeUrl).toBe('https://www.trumf.no');
    expect(sats?.gyldigFra).toEqual(FORVENTET_GYLDIG_FRA);
  });

  it('Trumf til EuroBonus: 13,5 poeng per Trumf-krone', () => {
    const sats = SATS_SEED.find(
      (s) => s.kilde === 'Trumf' && s.poengtype === 'TRUMF_TIL_EUROBONUS',
    );
    expect(sats?.verdi.toString()).toBe('13.5');
    expect(sats?.kildeUrl).toBe('https://www.trumf.no');
    expect(sats?.gyldigFra).toEqual(FORVENTET_GYLDIG_FRA);
  });

  it('Trumf-overføringsgrense: 200 Trumf-kroner (20 000 øre)', () => {
    const sats = SATS_SEED.find(
      (s) => s.kilde === 'Trumf' && s.poengtype === 'TRUMF_OVERFORINGSGRENSE',
    );
    expect(sats?.verdi.toString()).toBe('20000');
    expect(sats?.kildeUrl).toBe('https://www.trumf.no');
    expect(sats?.gyldigFra).toEqual(FORVENTET_GYLDIG_FRA);
  });

  it('Trumf til EuroBonus og overføringsgrensen er markert som verifisert sammen (docs/verifiseringsliste.md: punkt 4 bekreftet, samme Trumf-app-skjermbilde, resten «delvis»)', () => {
    const verifiserteTyper = ['TRUMF_TIL_EUROBONUS', 'TRUMF_OVERFORINGSGRENSE'];
    const verifiserte = SATS_SEED.filter(
      (s) => s.kilde === 'Trumf' && verifiserteTyper.includes(s.poengtype),
    );
    expect(verifiserte).toHaveLength(2);
    for (const sats of verifiserte) {
      expect(sats.verifisertDato).toEqual(new Date('2026-11-17T00:00:00.000Z'));
    }

    const uverifiserte = SATS_SEED.filter(
      (s) => !(s.kilde === 'Trumf' && verifiserteTyper.includes(s.poengtype)),
    );
    expect(uverifiserte).toHaveLength(4);
    for (const sats of uverifiserte) {
      expect(sats.verifisertDato).toBeNull();
    }
  });
});

describe('BUTIKK_SEED (FR-23)', () => {
  const FORVENTEDE_BUTIKKER = [
    'MENY',
    'KIWI',
    'SPAR',
    'Joker',
    'CC Mat',
    "Jacob's",
    'Lerøy Mat',
    'Nærbutikken',
    'Gigaboks',
  ];

  it('har nøyaktig de ni Trumf-butikkene', () => {
    expect(BUTIKK_SEED).toHaveLength(9);
    expect(BUTIKK_SEED.map((b) => b.navn).sort()).toEqual([...FORVENTEDE_BUTIKKER].sort());
  });

  it('alle ni godtar American Express (NorgesGruppen-kjeder)', () => {
    for (const butikk of BUTIKK_SEED) {
      expect(butikk.amexGodtas).toBe(true);
    }
  });
});

// Story 5.2 (NFR-1, NFR-6): AC-en krever 10-15 oppdiktede kjøp -- denne testen
// bekrefter bare FORMEN på listen (antall, gyldige kortkoder, minst én butikk
// utenfor de ni for å vise 0-Trumf-poeng-grenen) — selve poengberegningen gjøres
// av de allerede testede domain-funksjonene når seed-skriptet faktisk kjører mot
// en database (ikke gjentatt her, se tests/domain/).
describe('TESTKJOP_SEED (Story 5.2, NFR-1)', () => {
  it('har mellom 10 og 15 oppdiktede kjøp', () => {
    expect(TESTKJOP_SEED.length).toBeGreaterThanOrEqual(10);
    expect(TESTKJOP_SEED.length).toBeLessThanOrEqual(15);
  });

  it('alle radene bruker en gyldig kortkode', () => {
    for (const rad of TESTKJOP_SEED) {
      expect(['amex-elite', 'mastercard-premium']).toContain(rad.kortKode);
    }
  });

  it('minst én rad bruker en butikk UTENFOR de ni (viser 0-Trumf-poeng-grenen)', () => {
    const butikkNavn = new Set<string>(BUTIKK_SEED.map((b) => b.navn));
    const utenforDeNi = TESTKJOP_SEED.filter((rad) => !butikkNavn.has(rad.butikk));
    expect(utenforDeNi.length).toBeGreaterThanOrEqual(1);
  });

  // Review-triage (2026-12-05): en tidligere kodekommentar hevdet "åtte av ni"
  // butikker, men koden brukte faktisk alle ni -- udekket av noen test. Denne
  // testen beviser nå det FAKTISKE tallet, slik at kommentar/kode/test ikke kan
  // drifte fra hverandre igjen.
  it('de butikkene som ER blant de ni, bruker EKSAKT samme skrivemåte som BUTIKK_SEED', () => {
    const butikkNavn = new Set<string>(BUTIKK_SEED.map((b) => b.navn));
    const innenforDeNi = TESTKJOP_SEED.filter((rad) => butikkNavn.has(rad.butikk));
    for (const rad of innenforDeNi) {
      expect(BUTIKK_SEED.map((b) => b.navn)).toContain(rad.butikk);
    }

    const unikeTrumfButikker = new Set(innenforDeNi.map((rad) => rad.butikk));
    expect(unikeTrumfButikker.size).toBe(9);
  });

  it('minst én rad har Trippel-Trumf, og den datoen er en faktisk torsdag', () => {
    const trippelRader = TESTKJOP_SEED.filter((rad) => rad.trippelTrumf);
    expect(trippelRader.length).toBeGreaterThanOrEqual(1);
    for (const rad of trippelRader) {
      const dato = new Date(`${rad.dato}T00:00:00.000Z`);
      expect(dato.getUTCDay()).toBe(4); // 4 = torsdag
    }
  });

  it('alle beløp er positive', () => {
    for (const rad of TESTKJOP_SEED) {
      expect(rad.belopKr).toBeGreaterThan(0);
    }
  });
});
