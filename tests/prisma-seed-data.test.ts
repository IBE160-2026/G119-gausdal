import { describe, expect, it } from 'vitest';
import { SATS_SEED, BUTIKK_SEED } from '../prisma/seed';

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
