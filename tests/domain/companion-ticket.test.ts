import { describe, expect, it } from 'vitest';
import { nermesteCompanionTicketGrense } from '../../src/domain/companion-ticket';

// FR-19 / AD-2: ren funksjon, ingen database/nettverk — samme mønster som
// tests/domain/fly-premium.test.ts.
describe('nermesteCompanionTicketGrense (FR-19)', () => {
  it('0 kr brukt gir nærmeste grense 150 000 kr', () => {
    expect(nermesteCompanionTicketGrense(0)).toEqual({ grenseOre: 150_000_00, gjenstaendeOre: 150_000_00 });
  });

  it('midt mellom de to grensene gir den neste, ikke nådde grensen', () => {
    expect(nermesteCompanionTicketGrense(200_000_00)).toEqual({
      grenseOre: 300_000_00,
      gjenstaendeOre: 100_000_00,
    });
  });

  it('nøyaktig på en grense gir den grensen med 0 gjenstående', () => {
    expect(nermesteCompanionTicketGrense(150_000_00)).toEqual({ grenseOre: 150_000_00, gjenstaendeOre: 0 });
  });

  it('over den høyeste grensen gir 300 000 kr med 0 gjenstående', () => {
    expect(nermesteCompanionTicketGrense(350_000_00)).toEqual({ grenseOre: 300_000_00, gjenstaendeOre: 0 });
  });
});
