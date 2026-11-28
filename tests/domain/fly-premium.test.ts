import { describe, expect, it } from 'vitest';
import { nermesteFlyPremiumNiva } from '../../src/domain/fly-premium';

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
