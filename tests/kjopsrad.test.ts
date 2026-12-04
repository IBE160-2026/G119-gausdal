import { describe, expect, it } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import Kjopsrad from '../src/app/components/kjopsrad';

// Spec-2-5 (FR-11, UX-DR10, UX-DR14): Kjopsrad er en ren funksjonskomponent
// (ingen database/nettverk) — kalles direkte og rendres med
// renderToStaticMarkup, samme mønster som tests/poengfordeling.test.ts.
describe('Kjopsrad (FR-11, UX-DR10, UX-DR14)', () => {
  it('visCa: true — poengSum har "ca." foran', () => {
    const html = renderToStaticMarkup(
      Kjopsrad({
        butikk: 'KIWI',
        dato: new Date('2026-11-28T00:00:00.000Z'),
        belopOre: 45000,
        kortNavn: 'Amex Elite',
        poengSum: 150,
        visCa: true,
      }),
    );

    expect(html).toContain('ca. 150 poeng');
  });

  it('visCa: false — poengSum er eksakt, ingen "ca."', () => {
    const html = renderToStaticMarkup(
      Kjopsrad({
        butikk: 'Rema 1000',
        dato: new Date('2026-11-28T00:00:00.000Z'),
        belopOre: 45000,
        kortNavn: 'Amex Elite',
        poengSum: 90,
        visCa: false,
      }),
    );

    expect(html).not.toContain('ca.');
    expect(html).toContain('90 poeng');
  });

  it('viser butikk, norsk langformat-dato, beløp i kroner og kortnavn', () => {
    const html = renderToStaticMarkup(
      Kjopsrad({
        butikk: 'KIWI',
        dato: new Date('2026-11-28T00:00:00.000Z'),
        belopOre: 45000,
        kortNavn: 'Amex Elite',
        poengSum: 150,
        visCa: true,
      }),
    );

    expect(html).toContain('KIWI');
    expect(html).toContain('28. november 2026');
    expect(html).toContain('450 kr');
    expect(html).toContain('Amex Elite');
  });

  it('beløp med øre-del vises med komma (ikke avrundet bort)', () => {
    const html = renderToStaticMarkup(
      Kjopsrad({
        butikk: 'KIWI',
        dato: new Date('2026-11-28T00:00:00.000Z'),
        belopOre: 123450,
        kortNavn: 'Amex Elite',
        poengSum: 150,
        visCa: true,
      }),
    );

    expect(html).toContain('1 234,50 kr');
  });

  it('ingen rad er en lenke eller knapp (Boundaries: ikke trykkbar, Story 2.6s ansvar)', () => {
    const html = renderToStaticMarkup(
      Kjopsrad({
        butikk: 'KIWI',
        dato: new Date('2026-11-28T00:00:00.000Z'),
        belopOre: 45000,
        kortNavn: 'Amex Elite',
        poengSum: 150,
        visCa: true,
      }),
    );

    expect(html).not.toContain('<a ');
    expect(html).not.toContain('<button');
  });
});
