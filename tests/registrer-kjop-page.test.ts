import { beforeEach, describe, expect, it, vi } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import RegistrerKjopSide from '../src/app/registrer-kjop/page';

// Spec-2-5 (Annelis 2026-12-04-ønske): "Nylige kjøp"-seksjonen på
// /registrer-kjop, samme mocking-mønster som tests/hjem-page.test.ts og
// tests/meg-page.test.ts (mocker krevFullfortOppsett og db, og
// next/navigation siden RegistrerKjopForm kaller useRouter() direkte —
// samme begrunnelse som meg-page.test.ts bruker for SaldoForm/
// LoggUtKnapp).
const { findManyBrukerKortMock, findManyButikkMock, findManyKjopMock, krevFullfortOppsettMock } =
  vi.hoisted(() => ({
    findManyBrukerKortMock: vi.fn(),
    findManyButikkMock: vi.fn(),
    findManyKjopMock: vi.fn(),
    krevFullfortOppsettMock: vi.fn(),
  }));

vi.mock('../src/app/db', () => ({
  db: {
    brukerKort: { findMany: findManyBrukerKortMock },
    butikk: { findMany: findManyButikkMock },
    kjop: { findMany: findManyKjopMock },
  },
}));

vi.mock('../src/app/krev-sesjon', () => ({
  krevFullfortOppsett: krevFullfortOppsettMock,
}));

vi.mock('next/navigation', () => ({
  useRouter: () => ({ push: vi.fn(), refresh: vi.fn() }),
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

describe('RegistrerKjopSide (spec-2-5: "Nylige kjøp")', () => {
  beforeEach(() => {
    findManyBrukerKortMock.mockReset();
    findManyButikkMock.mockReset();
    findManyKjopMock.mockReset();
    krevFullfortOppsettMock.mockReset();
    krevFullfortOppsettMock.mockResolvedValue({ user: { id: 'bruker-1' } });
    findManyBrukerKortMock.mockResolvedValue([]);
    findManyButikkMock.mockResolvedValue([]);
  });

  it('ingen kjøp: "Nylige kjøp"-seksjonen vises ikke', async () => {
    findManyKjopMock.mockResolvedValueOnce([]);

    const html = renderToStaticMarkup(await RegistrerKjopSide());

    expect(html).not.toContain('Nylige kjøp');
  });

  it('henter de 5 nyeste kjøpene for innlogget bruker, sortert kjopsdato DESC/createdAt DESC', async () => {
    findManyKjopMock.mockResolvedValueOnce([]);

    await RegistrerKjopSide();

    expect(findManyKjopMock).toHaveBeenCalledWith({
      where: { brukerId: 'bruker-1' },
      include: { poengtransaksjoner: true, kort: true },
      orderBy: [{ kjopsdato: 'desc' }, { createdAt: 'desc' }, { id: 'desc' }],
      take: 5,
    });
  });

  it('viser "Nylige kjøp" med Kjopsrad-rader når kjøp finnes', async () => {
    findManyKjopMock.mockResolvedValueOnce([kjopRad()]);

    const html = renderToStaticMarkup(await RegistrerKjopSide());

    expect(html).toContain('Nylige kjøp');
    expect(html).toContain('KIWI');
    expect(html).toContain('ca. 150 poeng');
  });

  // Annelis forslag 2026-12-06: tilbake til Hjem fra Registrer kjøp, siden
  // denne siden ligger utenfor (app)-rutegruppen og dermed ikke har
  // fanelinjen å navigere tilbake med.
  it('viser en lenke tilbake til Hjem', async () => {
    findManyKjopMock.mockResolvedValueOnce([]);

    const html = renderToStaticMarkup(await RegistrerKjopSide());

    expect(html).toContain('href="/"');
    expect(html).toContain('Tilbake til Hjem');
  });

  it('rekkefølgen fra findMany bevares i rendret HTML (ingen omsortering/reversering)', async () => {
    findManyKjopMock.mockResolvedValueOnce([
      kjopRad({ id: 'kjop-1', butikk: 'KIWI' }),
      kjopRad({ id: 'kjop-2', butikk: 'Rema 1000' }),
      kjopRad({ id: 'kjop-3', butikk: 'Meny' }),
    ]);

    const html = renderToStaticMarkup(await RegistrerKjopSide());

    const posKiwi = html.indexOf('KIWI');
    const posRema = html.indexOf('Rema 1000');
    const posMeny = html.indexOf('Meny');

    expect(posKiwi).toBeGreaterThanOrEqual(0);
    expect(posRema).toBeGreaterThan(posKiwi);
    expect(posMeny).toBeGreaterThan(posRema);
  });
});
