import { beforeEach, describe, expect, it, vi } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import KjopDetaljSide from '../src/app/(app)/kjop/[id]/page';

// Spec-2-6 (FR-10, NFR-9/AR-8): /kjop/[id] henter kjøpet og verifiserer
// eierskap FØR noe vises — samme mocking-mønster som tests/kjop-page.test.ts
// (mocker krevSesjon, db og next/navigation). `redirect()` kaster alltid i
// virkeligheten (den returnerer aldri), så mocken må gjøre det samme for at
// kontrollflyten i page.tsx skal testes riktig (samme mønster som
// tests/krev-sesjon.test.ts).
const { findUniqueKjopMock, findManyBrukerKortMock, findManyButikkMock, krevSesjonMock, redirectMock } =
  vi.hoisted(() => ({
    findUniqueKjopMock: vi.fn(),
    findManyBrukerKortMock: vi.fn(),
    findManyButikkMock: vi.fn(),
    krevSesjonMock: vi.fn(),
    redirectMock: vi.fn((url: string) => {
      throw new Error(`REDIRECT:${url}`);
    }),
  }));

vi.mock('../src/app/db', () => ({
  db: {
    kjop: { findUnique: findUniqueKjopMock },
    brukerKort: { findMany: findManyBrukerKortMock },
    butikk: { findMany: findManyButikkMock },
  },
}));

vi.mock('../src/app/krev-sesjon', () => ({
  krevSesjon: krevSesjonMock,
}));

vi.mock('next/navigation', () => ({
  redirect: redirectMock,
  useRouter: () => ({ push: vi.fn(), refresh: vi.fn() }),
}));

function kjopRad(overrides: Partial<Record<string, unknown>> = {}) {
  return {
    id: 'kjop-1',
    brukerId: 'bruker-1',
    butikk: 'KIWI',
    belopOre: 45000,
    kortId: 'kort-amex-elite',
    kjopsdato: new Date('2026-11-28T00:00:00.000Z'),
    trippelTrumf: false,
    kort: { id: 'kort-amex-elite', navn: 'Amex Elite' },
    poengtransaksjoner: [
      { kilde: 'KORT', poeng: 90 },
      { kilde: 'TRUMF', poeng: 60 },
    ],
    ...overrides,
  };
}

describe('KjopDetaljSide (spec-2-6: FR-10, NFR-9/AR-8)', () => {
  beforeEach(() => {
    findUniqueKjopMock.mockReset();
    findManyBrukerKortMock.mockReset();
    findManyButikkMock.mockReset();
    krevSesjonMock.mockReset();
    redirectMock.mockClear();

    krevSesjonMock.mockResolvedValue({ user: { id: 'bruker-1' } });
    findManyBrukerKortMock.mockResolvedValue([]);
    findManyButikkMock.mockResolvedValue([]);
  });

  it('omdirigerer til /kjop når kjøpet ikke finnes', async () => {
    findUniqueKjopMock.mockResolvedValueOnce(null);

    await expect(
      KjopDetaljSide({ params: Promise.resolve({ id: 'kjop-ukjent' }) }),
    ).rejects.toThrow('REDIRECT:/kjop');
    expect(redirectMock).toHaveBeenCalledWith('/kjop');
  });

  it('omdirigerer til /kjop (NFR-9/AR-8) når kjøpet tilhører en annen bruker', async () => {
    findUniqueKjopMock.mockResolvedValueOnce(kjopRad({ brukerId: 'bruker-ANNEN' }));

    await expect(
      KjopDetaljSide({ params: Promise.resolve({ id: 'kjop-1' }) }),
    ).rejects.toThrow('REDIRECT:/kjop');
    expect(redirectMock).toHaveBeenCalledWith('/kjop');
  });

  it('viser redigeringsskjemaet forhåndsutfylt med kjøpets verdier når eierskapet stemmer', async () => {
    findUniqueKjopMock.mockResolvedValueOnce(kjopRad());

    const html = renderToStaticMarkup(
      await KjopDetaljSide({ params: Promise.resolve({ id: 'kjop-1' }) }),
    );

    expect(redirectMock).not.toHaveBeenCalled();
    expect(html).toContain('Rediger kjøp');
    expect(html).toContain('KIWI');
    expect(html).toContain('value="450"');
  });

  it('Patch 1: kjøpets kort vises i skjemaet selv når brukeren ikke lenger "har" det i BrukerKort', async () => {
    findUniqueKjopMock.mockResolvedValueOnce(
      kjopRad({ kortId: 'kort-gammelt', kort: { id: 'kort-gammelt', navn: 'Gammelt Kort' } }),
    );
    findManyBrukerKortMock.mockResolvedValueOnce([]); // brukeren har byttet bort fra dette kortet

    const html = renderToStaticMarkup(
      await KjopDetaljSide({ params: Promise.resolve({ id: 'kjop-1' }) }),
    );

    expect(redirectMock).not.toHaveBeenCalled();
    expect(html).toContain('Gammelt Kort');
  });

  it('kjøpet slås opp med den oppgitte id-en fra ruten', async () => {
    findUniqueKjopMock.mockResolvedValueOnce(kjopRad());

    await KjopDetaljSide({ params: Promise.resolve({ id: 'kjop-1' }) });

    expect(findUniqueKjopMock).toHaveBeenCalledWith({
      where: { id: 'kjop-1' },
      include: { kort: true },
    });
  });
});
