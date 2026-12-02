import { describe, expect, it } from 'vitest';
import { formaterDato, formaterTall } from '../src/app/norsk-format';

// UX-DR14: ren funksjon, ingen database/nettverk — samme mønster som
// tests/tall.test.ts.
describe('formaterTall (UX-DR14)', () => {
  it('formaterer null', () => {
    expect(formaterTall(0)).toBe('0');
  });

  it('formaterer ett siffer', () => {
    expect(formaterTall(7)).toBe('7');
  });

  it('formaterer tre siffer uten mellomrom', () => {
    expect(formaterTall(180)).toBe('180');
  });

  it('formaterer fire siffer med mellomrom som tusenskille', () => {
    expect(formaterTall(1234)).toBe('1 234');
  });

  it('formaterer seks siffer med to mellomrom', () => {
    expect(formaterTall(180000)).toBe('180 000');
  });

  it('formaterer et tall rett over en tusenskille-grense', () => {
    expect(formaterTall(62400)).toBe('62 400');
  });

  it('krasjer ikke på negative tall, og formaterer dem likt', () => {
    expect(formaterTall(-1234)).toBe('-1 234');
  });
});

// Spec-1-7 / FR-4: formaterDato brukes for Megs "sist oppdatert
// [dato]"-tekst.
describe('formaterDato (spec-1-7)', () => {
  it('formaterer en dato som lang norsk dato', () => {
    expect(formaterDato(new Date('2026-11-28T12:00:00Z'))).toBe('28. november 2026');
  });

  it('formaterer en annen måned/dag riktig', () => {
    expect(formaterDato(new Date('2026-01-03T12:00:00Z'))).toBe('3. januar 2026');
  });
});
