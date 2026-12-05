import { describe, expect, it } from 'vitest';
import { beregnAnbefaltKort } from '../../src/domain/anbefaling';

const AMEX_SATS = 20;
const MASTERCARD_SATS = 15;

// FR-22 / FR-23 / FR-2 / AR-12 (spec-4-1): testene navngis med kravet de
// dekker (AR-12), samme mønster som tests/domain/trumf.test.ts.
describe('beregnAnbefaltKort (FR-22)', () => {
  it('800 kr hos KIWI, begge kort godtas -> Amex Elite anbefales (160 > 120 poeng)', () => {
    const resultat = beregnAnbefaltKort(80000, [
      { kortId: 'amex', satsPer100Kr: AMEX_SATS, godtas: true },
      { kortId: 'mc', satsPer100Kr: MASTERCARD_SATS, godtas: true },
    ]);

    expect(resultat).toEqual({
      kort: [
        { kortId: 'amex', poeng: 160, godtas: true },
        { kortId: 'mc', poeng: 120, godtas: true },
      ],
      anbefaltKortId: 'amex',
    });
  });

  it('FR-23: Amex godtas ikke her -> Mastercard Premium anbefales, Amex merkes godtas:false', () => {
    const resultat = beregnAnbefaltKort(80000, [
      { kortId: 'amex', satsPer100Kr: AMEX_SATS, godtas: false },
      { kortId: 'mc', satsPer100Kr: MASTERCARD_SATS, godtas: true },
    ]);

    expect(resultat.anbefaltKortId).toBe('mc');
    expect(resultat.kort.find((k) => k.kortId === 'amex')).toEqual({
      kortId: 'amex',
      poeng: 160,
      godtas: false,
    });
  });

  it('FR-2: brukeren har bare ett kort -> det kortet regnes og anbefales', () => {
    const resultat = beregnAnbefaltKort(80000, [
      { kortId: 'amex', satsPer100Kr: AMEX_SATS, godtas: true },
    ]);

    expect(resultat).toEqual({
      kort: [{ kortId: 'amex', poeng: 160, godtas: true }],
      anbefaltKortId: 'amex',
    });
  });

  it('ett kort, men det godtas ikke her -> anbefaltKortId er null (ikke det eneste kortet uansett)', () => {
    const resultat = beregnAnbefaltKort(80000, [
      { kortId: 'amex', satsPer100Kr: AMEX_SATS, godtas: false },
    ]);

    expect(resultat.anbefaltKortId).toBeNull();
    expect(resultat.kort).toEqual([{ kortId: 'amex', poeng: 160, godtas: false }]);
  });

  it('uavgjort poengsum mellom to godtatte kandidater -> den FØRSTE i listen vinner', () => {
    const resultat = beregnAnbefaltKort(80000, [
      { kortId: 'kort-a', satsPer100Kr: AMEX_SATS, godtas: true },
      { kortId: 'kort-b', satsPer100Kr: AMEX_SATS, godtas: true },
    ]);

    expect(resultat.anbefaltKortId).toBe('kort-a');
  });

  it('ingen kandidat godtas -> anbefaltKortId er null, men alle poeng regnes likevel', () => {
    const resultat = beregnAnbefaltKort(80000, [
      { kortId: 'amex', satsPer100Kr: AMEX_SATS, godtas: false },
      { kortId: 'mc', satsPer100Kr: MASTERCARD_SATS, godtas: false },
    ]);

    expect(resultat.anbefaltKortId).toBeNull();
    expect(resultat.kort).toEqual([
      { kortId: 'amex', poeng: 160, godtas: false },
      { kortId: 'mc', poeng: 120, godtas: false },
    ]);
  });

  it('en lavere-poeng kandidat kan likevel bli anbefalt hvis den høyere-poeng ikke godtas', () => {
    const resultat = beregnAnbefaltKort(80000, [
      { kortId: 'amex', satsPer100Kr: AMEX_SATS, godtas: false },
      { kortId: 'mc', satsPer100Kr: MASTERCARD_SATS, godtas: true },
    ]);

    // Amex (160) > Mastercard (120), men Amex godtas ikke -> Mastercard
    // anbefales selv om det isolert gir færre poeng.
    expect(resultat.anbefaltKortId).toBe('mc');
  });

  it('0 kr (grensetilfelle) -> 0 poeng for alle kandidater, første godtatte anbefales', () => {
    const resultat = beregnAnbefaltKort(0, [
      { kortId: 'amex', satsPer100Kr: AMEX_SATS, godtas: true },
      { kortId: 'mc', satsPer100Kr: MASTERCARD_SATS, godtas: true },
    ]);

    expect(resultat.anbefaltKortId).toBe('amex');
    expect(resultat.kort.every((k) => k.poeng === 0)).toBe(true);
  });

  it('tre kandidater, blandet godtas -> anbefaler den med høyest poeng blant de godtatte', () => {
    const resultat = beregnAnbefaltKort(80000, [
      { kortId: 'lav', satsPer100Kr: 5, godtas: true },
      { kortId: 'hoy-men-ikke-godtatt', satsPer100Kr: 25, godtas: false },
      { kortId: 'mc', satsPer100Kr: MASTERCARD_SATS, godtas: true },
    ]);

    // Poeng: lav=40, hoy-men-ikke-godtatt=200 (men godtas ikke), mc=120 —
    // høyest blant de godtatte er mc, selv om hoy-men-ikke-godtatt isolert
    // ville gitt flest poeng.
    expect(resultat.kort).toEqual([
      { kortId: 'lav', poeng: 40, godtas: true },
      { kortId: 'hoy-men-ikke-godtatt', poeng: 200, godtas: false },
      { kortId: 'mc', poeng: 120, godtas: true },
    ]);
    expect(resultat.anbefaltKortId).toBe('mc');
  });

  it('tre kandidater, uavgjort mellom to av dem -> den FØRSTE av de to godtatte vinner', () => {
    const resultat = beregnAnbefaltKort(80000, [
      { kortId: 'lav', satsPer100Kr: 5, godtas: true },
      { kortId: 'forste-uavgjort', satsPer100Kr: AMEX_SATS, godtas: true },
      { kortId: 'andre-uavgjort', satsPer100Kr: AMEX_SATS, godtas: true },
    ]);

    expect(resultat.anbefaltKortId).toBe('forste-uavgjort');
  });

  it('tom kandidatliste -> tom kort-liste, anbefaltKortId null', () => {
    expect(beregnAnbefaltKort(80000, [])).toEqual({ kort: [], anbefaltKortId: null });
  });

  it('bruker bare argumentene den får, uansett sats (SK-5/AR-4: kilde-agnostisk)', () => {
    const resultat = beregnAnbefaltKort(100000, [{ kortId: 'x', satsPer100Kr: 2, godtas: true }]);

    expect(resultat.kort[0].poeng).toBe(20);
  });
});
