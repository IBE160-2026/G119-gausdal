import { describe, expect, it } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import Poengfordeling from '../src/app/components/poengfordeling';

// FR-16 / UX-DR9 / UX-DR14: Poengfordeling er en ren funksjonskomponent
// (ingen database/nettverk) — kalles direkte og rendres med
// renderToStaticMarkup, samme mønster som tests/meg-page.test.ts.
describe('Poengfordeling (FR-16, UX-DR9, UX-DR14)', () => {
  it('trumfStottet: true, trumfPoeng > 0 — viser "ca." og ingen forklaringstekst', () => {
    const html = renderToStaticMarkup(
      Poengfordeling({ kortpoeng: 90, trumfPoeng: 60, trumfStottet: true }),
    );

    expect(html).toContain('ca. 60 poeng');
    expect(html).not.toContain('Denne butikken gir ikke Trumf-poeng i appen ennå.');
  });

  it('trumfStottet: false — viser eksakt "0 poeng" (ingen "ca.") og forklaringstekst', () => {
    const html = renderToStaticMarkup(
      Poengfordeling({ kortpoeng: 19, trumfPoeng: 0, trumfStottet: false }),
    );

    expect(html).toContain('0 poeng');
    expect(html).not.toContain('ca. 0 poeng');
    expect(html).toContain('Denne butikken gir ikke Trumf-poeng i appen ennå.');
  });

  it('trumfStottet: true, trumfPoeng: 0 — viser eksakt "0 poeng" uten "ca." (ingen reell usikkerhet om et resultat på 0)', () => {
    const html = renderToStaticMarkup(
      Poengfordeling({ kortpoeng: 0, trumfPoeng: 0, trumfStottet: true }),
    );

    expect(html).not.toContain('ca.');
    expect(html).toContain('0 poeng');
    // Butikken ER støttet her, så forklaringen om butikker utenfor de ni
    // skal ikke vises — bare trumfStottet: false viser den.
    expect(html).not.toContain('Denne butikken gir ikke Trumf-poeng i appen ennå.');
  });
});
