import { beforeEach, describe, expect, it, vi } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import KjopSide from '../src/app/(app)/kjop/page';

// Spec-2-5 (FR-11, UX-DR10, UX-DR12, NFR-9/AR-8): samme mocking-mønster
// som tests/hjem-page.test.ts (mocker krevSesjon og db slik at testen
// kjører uten database/nettverk). KjopSide() er en Server Component (async
// function som returnerer et React-element direkte, ikke JSX), så den
// kalles direkte og resultatet rendres med renderToStaticMarkup.
const { findManyKjopMock, krevSesjonMock } = vi.hoisted(() => ({
  findManyKjopMock: vi.fn(),
  krevSesjonMock: vi.fn(),
}));

vi.mock('../src/app/db', () => ({
  db: {
    kjop: { findMany: findManyKjopMock },
  },
}));

vi.mock('../src/app/krev-sesjon', () => ({
  krevSesjon: krevSesjonMock,
}));

function kjopRad(overrides: Partial<Record<string, unknown>> = {}) {
  return {
    id: 'kjop-1',
    butikk: 'KIWI',
    belopOre: 45000,
    kjopsdato: new Date('2026-11-28T00:00:00.000Z'),
    kort: { navn: 'Amex Elite' },
    poengtransaksjoner: [
      { kilde: 'KORT', poeng: 90 },
      { kilde: 'TRUMF', poeng: 60 },
    ],
    ...overrides,
  };
}

describe('KjopSide (spec-2-5: FR-11, UX-DR10, UX-DR12, NFR-9/AR-8)', () => {
  beforeEach(() => {
    findManyKjopMock.mockReset();
    krevSesjonMock.mockReset();
    krevSesjonMock.mockResolvedValue({ user: { id: 'bruker-1' } });
  });

  it('ingen kjøp: viser tom tilstand med «Registrer første kjøp», ikke en duplisert "Registrer kjøp"-lenke', async () => {
    findManyKjopMock.mockResolvedValueOnce([]);

    const html = renderToStaticMarkup(await KjopSide());

    expect(html).toContain('Registrer første kjøp');
    // Skal bare forekomme én gang — ikke både den vanlige lenken og
    // tom-tilstandens egen primærknapp (Boundaries).
    const antallRegistrerLenker = (html.match(/registrer-kjop/g) ?? []).length;
    expect(antallRegistrerLenker).toBe(1);
  });

  it('spørringen filtreres på innlogget bruker og sorteres kjopsdato DESC, createdAt DESC', async () => {
    findManyKjopMock.mockResolvedValueOnce([]);

    await KjopSide();

    expect(findManyKjopMock).toHaveBeenCalledWith({
      where: { brukerId: 'bruker-1' },
      include: { poengtransaksjoner: true, kort: true },
      orderBy: [{ kjopsdato: 'desc' }, { createdAt: 'desc' }, { id: 'desc' }],
    });
  });

  it('rekkefølgen fra findMany bevares i rendret HTML (ingen omsortering/reversering)', async () => {
    findManyKjopMock.mockResolvedValueOnce([
      kjopRad({ id: 'kjop-1', butikk: 'KIWI' }),
      kjopRad({ id: 'kjop-2', butikk: 'Rema 1000' }),
      kjopRad({ id: 'kjop-3', butikk: 'Meny' }),
    ]);

    const html = renderToStaticMarkup(await KjopSide());

    const posKiwi = html.indexOf('KIWI');
    const posRema = html.indexOf('Rema 1000');
    const posMeny = html.indexOf('Meny');

    expect(posKiwi).toBeGreaterThanOrEqual(0);
    expect(posRema).toBeGreaterThan(posKiwi);
    expect(posMeny).toBeGreaterThan(posRema);
  });

  it('viser alle kjøp som rader med butikk, "ca." når Trumf-delen er over 0', async () => {
    findManyKjopMock.mockResolvedValueOnce([
      kjopRad({ id: 'kjop-1', butikk: 'KIWI' }),
      kjopRad({
        id: 'kjop-2',
        butikk: 'Rema 1000',
        poengtransaksjoner: [
          { kilde: 'KORT', poeng: 90 },
          { kilde: 'TRUMF', poeng: 0 },
        ],
      }),
    ]);

    const html = renderToStaticMarkup(await KjopSide());

    expect(html).toContain('KIWI');
    expect(html).toContain('ca. 150 poeng');
    expect(html).toContain('Rema 1000');
    expect(html).toContain('90 poeng');
  });
});
