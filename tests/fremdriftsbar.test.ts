import { describe, expect, it } from 'vitest';
import { beregnProsenter } from '../src/app/components/fremdriftsbar';

describe('beregnProsenter', () => {
  it('gir riktig prosent for overfort alene (ventende = 0)', () => {
    expect(beregnProsenter(62400, 0, 180000)).toEqual({
      prosentOverfort: (62400 / 180000) * 100,
      prosentVentende: 0,
    });
  });

  it('deler overfort og ventende i to segmenter som summerer korrekt', () => {
    expect(beregnProsenter(50000, 30000, 100000)).toEqual({
      prosentOverfort: 50,
      prosentVentende: 30,
    });
  });

  it('klamper overfort til 100 % når overfort > mal', () => {
    const { prosentOverfort } = beregnProsenter(200000, 0, 180000);
    expect(prosentOverfort).toBe(100);
  });

  it('klamper ventende-segmentet så summen aldri overstiger 100 % (overfort fyller alt)', () => {
    expect(beregnProsenter(120000, 50000, 100000)).toEqual({
      prosentOverfort: 100,
      prosentVentende: 0,
    });
  });

  it('klamper ventende-segmentet til resterende plass når overfort+ventende > mal', () => {
    const { prosentOverfort, prosentVentende } = beregnProsenter(70000, 50000, 100000);
    expect(prosentOverfort).toBe(70);
    expect(prosentVentende).toBe(30);
  });

  it('returnerer 0/0 uten å dele på null når mal er 0', () => {
    expect(beregnProsenter(0, 0, 0)).toEqual({ prosentOverfort: 0, prosentVentende: 0 });
  });
});
