import { describe, expect, it } from 'vitest';
import { flyPremiumBand, nermesteFlyPremiumNiva } from '../../src/domain/fly-premium';

// FR-20 / AD-2: ren funksjon, ingen database/nettverk — samme mønster som
// tests/domain/hello.test.ts.
describe('nermesteFlyPremiumNiva (FR-20)', () => {
  it('0 poeng gir nærmeste nivå 75 000', () => {
    expect(nermesteFlyPremiumNiva(0)).toEqual({ niva: 75000, gjenstaende: 75000 });
  });

  it('midt mellom to nivåer gir det neste, ikke nådde nivået', () => {
    expect(nermesteFlyPremiumNiva(80000)).toEqual({ niva: 125000, gjenstaende: 45000 });
  });

  it('nøyaktig på et nivå gir det nivået med 0 gjenstående', () => {
    expect(nermesteFlyPremiumNiva(75000)).toEqual({ niva: 75000, gjenstaende: 0 });
  });

  it('over det høyeste nivået gir 200 000 med 0 gjenstående', () => {
    expect(nermesteFlyPremiumNiva(250000)).toEqual({ niva: 200000, gjenstaende: 0 });
  });
});

describe('flyPremiumBand (FR-20)', () => {
  it('0 poeng gir nivå 1, bånd 0->75 000', () => {
    expect(flyPremiumBand(0)).toEqual({ naverendeNiva: 1, bandStart: 0, bandSlutt: 75000 });
  });

  it('midt i nivå 2 gir nivå 2, bånd 75 000->125 000', () => {
    expect(flyPremiumBand(100000)).toEqual({ naverendeNiva: 2, bandStart: 75000, bandSlutt: 125000 });
  });

  it('nøyaktig på en nivågrense gir det NYE nivået, ikke det gamle', () => {
    expect(flyPremiumBand(125000)).toEqual({ naverendeNiva: 3, bandStart: 125000, bandSlutt: 200000 });
  });

  it('på eller over høyeste nivå gir nivå 4 med et fullt bånd (start === slutt)', () => {
    expect(flyPremiumBand(200000)).toEqual({ naverendeNiva: 4, bandStart: 200000, bandSlutt: 200000 });
    expect(flyPremiumBand(250000)).toEqual({ naverendeNiva: 4, bandStart: 200000, bandSlutt: 200000 });
  });
});
