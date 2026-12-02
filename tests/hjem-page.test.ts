import { beforeEach, describe, expect, it, vi } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import HjemSide from '../src/app/(app)/page';

// Story 2.4 (AR-6): samme mocking-mønster som tests/meg-page.test.ts (mocker
// krevSesjon og db slik at testen kjører uten database/nettverk). HjemSide()
// er en Server Component (async function som returnerer et React-element
// direkte, ikke JSX), så den kalles direkte og resultatet rendres med
// renderToStaticMarkup for å kunne lese av tekstinnholdet.
const { findUniqueBrukerProfilMock, findManyBrukerKortMock, aggregateMock, krevSesjonMock } = vi.hoisted(
  () => ({
    findUniqueBrukerProfilMock: vi.fn(),
    findManyBrukerKortMock: vi.fn(),
    aggregateMock: vi.fn(),
    krevSesjonMock: vi.fn(),
  }),
);

vi.mock('../src/app/db', () => ({
  db: {
    brukerProfil: { findUnique: findUniqueBrukerProfilMock },
    brukerKort: { findMany: findManyBrukerKortMock },
    poengtransaksjon: { aggregate: aggregateMock },
  },
}));

vi.mock('../src/app/krev-sesjon', () => ({
  krevSesjon: krevSesjonMock,
}));

const BRUKER_PROFIL_BASE = {
  poengmal: 180000,
  trumfKoblet: true,
  kunSas: false,
  harCompanionTicket: false,
  harFlyPremium: false,
  bonuspoengIDag: 1000,
  bonuspoengSiste12Mnd: 0,
  amexForbrukOre: 0,
  trumfKronerOre: 0,
};

describe('HjemSide (Story 2.4, AR-6)', () => {
  beforeEach(() => {
    findUniqueBrukerProfilMock.mockReset();
    findManyBrukerKortMock.mockReset();
    aggregateMock.mockReset();
    krevSesjonMock.mockReset();
    krevSesjonMock.mockResolvedValue({ user: { id: 'bruker-1' } });
  });

  it('"poeng nå" = bonuspoengIDag + SUM av KORT-Poengtransaksjon.poeng', async () => {
    findUniqueBrukerProfilMock.mockResolvedValueOnce(BRUKER_PROFIL_BASE);
    findManyBrukerKortMock.mockResolvedValueOnce([]);
    aggregateMock.mockResolvedValueOnce({ _sum: { poeng: 250 } });

    const html = renderToStaticMarkup(await HjemSide());

    // 1000 (bonuspoengIDag) + 250 (KORT-sum) = 1250.
    expect(html).toContain('1 250');
  });

  it('aggregatet filtrerer på kilde: "KORT" (en TRUMF-kilde-rad skal IKKE telle med)', async () => {
    findUniqueBrukerProfilMock.mockResolvedValueOnce(BRUKER_PROFIL_BASE);
    findManyBrukerKortMock.mockResolvedValueOnce([]);
    aggregateMock.mockResolvedValueOnce({ _sum: { poeng: 250 } });

    await HjemSide();

    expect(aggregateMock).toHaveBeenCalledWith(
      expect.objectContaining({
        where: expect.objectContaining({ kilde: 'KORT' }),
      }),
    );
  });

  it('tåler at aggregatets sum er null (ingen KORT-rader ennå): "poeng nå" = bonuspoengIDag', async () => {
    findUniqueBrukerProfilMock.mockResolvedValueOnce(BRUKER_PROFIL_BASE);
    findManyBrukerKortMock.mockResolvedValueOnce([]);
    aggregateMock.mockResolvedValueOnce({ _sum: { poeng: null } });

    const html = renderToStaticMarkup(await HjemSide());

    expect(html).toContain('1 000');
  });
});
