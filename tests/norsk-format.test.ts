import { describe, expect, it } from 'vitest';
import { formaterTall } from '../src/app/norsk-format';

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
