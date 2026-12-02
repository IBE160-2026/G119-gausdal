import { describe, expect, it } from 'vitest';
import { beregnKortpoeng } from '../../src/domain/kortpoeng';

const AMEX_ELITE = 20;
const MASTERCARD_PREMIUM = 15;

// FR-13 / NFR-3 / AR-5 / AR-12: alle 15 radene i testtabellen
// (docs/vedlegg-satser.md, "Testtabell (regnet for hånd, skal kontrolleres
// av Anneli)") — regnet for hånd og bekreftet på nytt her, kolonnen
// "Forventet kortpoeng". Beløp konvertert til øre (AD-5).
//
// Noen rader (2/3, 4/6, 7/9) gir nøyaktig samme kall/resultat — kortpoeng
// bryr seg ikke om Trippel-Trumf-torsdag eller hvilken butikk (bare Trumf
// gjør det, Story 2.3). Bevisst beholdt som egne tester for sporbarhet
// tilbake til kildetabellens radnummer, ikke for å telle unike kombinasjoner.
describe('beregnKortpoeng (FR-13)', () => {
  it('rad 1: 450 kr, Amex Elite -> 90', () => {
    expect(beregnKortpoeng(45000, AMEX_ELITE)).toBe(90);
  });

  it('rad 2: 450 kr, Mastercard Premium -> 67 (67,5 rundet ned)', () => {
    expect(beregnKortpoeng(45000, MASTERCARD_PREMIUM)).toBe(67);
  });

  it('rad 3: 450 kr, Trippel-Trumf-torsdag, Mastercard Premium -> 67 (kortpoeng uendret av Trippel-Trumf)', () => {
    expect(beregnKortpoeng(45000, MASTERCARD_PREMIUM)).toBe(67);
  });

  it('rad 4: 99 kr, Amex Elite -> 19', () => {
    expect(beregnKortpoeng(9900, AMEX_ELITE)).toBe(19);
  });

  it('rad 5: 99 kr, Mastercard Premium -> 14', () => {
    expect(beregnKortpoeng(9900, MASTERCARD_PREMIUM)).toBe(14);
  });

  it('rad 6: 99 kr, butikk uten Trumf, Amex Elite -> 19 (kortpoeng uavhengig av butikk)', () => {
    expect(beregnKortpoeng(9900, AMEX_ELITE)).toBe(19);
  });

  it('rad 7: 1000 kr, butikk uten Trumf, Mastercard Premium -> 150', () => {
    expect(beregnKortpoeng(100000, MASTERCARD_PREMIUM)).toBe(150);
  });

  it('rad 8: 1000 kr, Amex Elite -> 200', () => {
    expect(beregnKortpoeng(100000, AMEX_ELITE)).toBe(200);
  });

  it('rad 9: 1000 kr, Trippel-Trumf-torsdag, Mastercard Premium -> 150', () => {
    expect(beregnKortpoeng(100000, MASTERCARD_PREMIUM)).toBe(150);
  });

  it('rad 10: 0 kr (grensetilfelle), Amex Elite -> 0', () => {
    expect(beregnKortpoeng(0, AMEX_ELITE)).toBe(0);
  });

  it('rad 11: 1 kr (grensetilfelle), Amex Elite -> 0', () => {
    expect(beregnKortpoeng(100, AMEX_ELITE)).toBe(0);
  });

  it('rad 12: 12 345,67 kr (høyt beløp), Mastercard Premium -> 1851 (1851,8505 rundet ned)', () => {
    expect(beregnKortpoeng(1234567, MASTERCARD_PREMIUM)).toBe(1851);
  });

  it('rad 13: 250 kr, Trippel-Trumf-torsdag, Amex Elite -> 50', () => {
    expect(beregnKortpoeng(25000, AMEX_ELITE)).toBe(50);
  });

  it('rad 14: 575 kr, Mastercard Premium -> 86 (86,25 rundet ned)', () => {
    expect(beregnKortpoeng(57500, MASTERCARD_PREMIUM)).toBe(86);
  });

  it('rad 15: 5000 kr, Amex Elite -> 1000', () => {
    expect(beregnKortpoeng(500000, AMEX_ELITE)).toBe(1000);
  });

  it('bruker bare argumentene den får, uansett sats (SK-5/AR-4: kilde-agnostisk)', () => {
    expect(beregnKortpoeng(100000, 16)).toBe(160);
  });

  it('fungerer for en sats med desimal, ikke bare heltallsrater (f.eks. 13,5)', () => {
    expect(beregnKortpoeng(100000, 13.5)).toBe(135);
  });

  it('sats 0 gir 0 poeng uansett beløp', () => {
    expect(beregnKortpoeng(100000, 0)).toBe(0);
  });
});
