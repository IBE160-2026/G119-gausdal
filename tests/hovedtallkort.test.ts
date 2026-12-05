import { describe, expect, it } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import Hovedtallkort from '../src/app/components/hovedtallkort';

// Story 3.2 (FR-17): isolert test av selve prop-videresendingen (uten
// (app)/page.tsx's database-mocking) — `ventende` skal nå frem til
// Fremdriftsbar, slik at en fremtidig regresjon i selve koblingen fanges
// her, ikke bare indirekte via tests/hjem-page.test.ts. Kalt direkte som
// funksjon (ikke JSX), samme mønster som tests/kjopsrad.test.ts siden
// denne filen er .ts, ikke .tsx.
describe('Hovedtallkort (Story 3.2, Trumf-kroner-tillegg 2026-12-05)', () => {
  it('sender ventende OG ventendeKronerOre videre til Fremdriftsbar sin skjermleser-tekst', () => {
    const html = renderToStaticMarkup(
      Hovedtallkort({ poengNa: 2700, poengmal: 180000, ventende: 675, ventendeKronerOre: 5000 }),
    );

    expect(html).toContain(
      'aria-label="2 700 av 180 000 poeng, 675 poeng (50 Trumf-kroner) venter på overføring"',
    );
  });

  it('ventendeKronerOre med øre-rest vises med komma-desimal (f.eks. 50,50 Trumf-kroner)', () => {
    const html = renderToStaticMarkup(
      Hovedtallkort({ poengNa: 2700, poengmal: 180000, ventende: 675, ventendeKronerOre: 5050 }),
    );

    expect(html).toContain('50,50 Trumf-kroner');
  });

  it('ventende=0 gir ingen "venter"-klausul, uansett ventendeKronerOre', () => {
    const html = renderToStaticMarkup(
      Hovedtallkort({ poengNa: 1000, poengmal: 180000, ventende: 0, ventendeKronerOre: 0 }),
    );

    expect(html).toContain('aria-label="1 000 av 180 000 poeng"');
    expect(html).not.toContain('venter på overføring');
  });
});
