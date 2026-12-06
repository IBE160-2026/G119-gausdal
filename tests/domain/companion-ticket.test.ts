import { describe, expect, it } from 'vitest';
import {
  companionTicketBand,
  harOpptjentCompanionTicket,
  nermesteCompanionTicketGrense,
} from '../../src/domain/companion-ticket';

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

describe('harOpptjentCompanionTicket (FR-19)', () => {
  it('0 kr brukt har ikke opptjent noen billett', () => {
    expect(harOpptjentCompanionTicket(0)).toBe(false);
  });

  it('like under 150 000 kr har ikke opptjent noen billett', () => {
    expect(harOpptjentCompanionTicket(149_999_99)).toBe(false);
  });

  it('nøyaktig 150 000 kr har opptjent billetten', () => {
    expect(harOpptjentCompanionTicket(150_000_00)).toBe(true);
  });

  it('over 150 000 kr har opptjent billetten', () => {
    expect(harOpptjentCompanionTicket(300_000_00)).toBe(true);
  });
});

describe('companionTicketBand (FR-19)', () => {
  it('rett etter første billett gir båndet 150 000->300 000 kr', () => {
    expect(companionTicketBand(150_000_00)).toEqual({ bandStartOre: 150_000_00, bandSluttOre: 300_000_00 });
  });

  it('midt mellom de to grensene gir samme bånd 150 000->300 000 kr', () => {
    expect(companionTicketBand(200_000_00)).toEqual({ bandStartOre: 150_000_00, bandSluttOre: 300_000_00 });
  });

  it('nøyaktig på den høyeste grensen gir et fullt bånd (start === slutt)', () => {
    expect(companionTicketBand(300_000_00)).toEqual({ bandStartOre: 300_000_00, bandSluttOre: 300_000_00 });
  });

  it('over den høyeste grensen gir fortsatt et fullt bånd', () => {
    expect(companionTicketBand(350_000_00)).toEqual({ bandStartOre: 300_000_00, bandSluttOre: 300_000_00 });
  });
});
