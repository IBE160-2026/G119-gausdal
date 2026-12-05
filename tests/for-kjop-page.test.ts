import { beforeEach, describe, expect, it, vi } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import ForKjopSide from '../src/app/(app)/for-kjop/page';
import type { ForKjopFormProps } from '../src/app/(app)/for-kjop/for-kjop-form';

// Spec-4-2: samme mocking-mønster som tests/hjem-page.test.ts (mocker db,
// krevSesjon og hentAktivSats slik at testen kjører uten database/nettverk).
// `ForKjopForm` mockes (samme begrunnelse som meg-page.test.ts mocker
// logg-ut-knapp/bytt-passord-form) — her for å kunne lese av NØYAKTIG
// hvilke props page.tsx sender videre, i stedet for å måtte simulere
// tastetrykk i en ren server-side rendering-test.
const {
  findUniqueBrukerProfilMock,
  findManyBrukerKortMock,
  findManyButikkMock,
  krevSesjonMock,
  hentAktivSatsMock,
  ForKjopFormMock,
} = vi.hoisted(() => ({
  findUniqueBrukerProfilMock: vi.fn(),
  findManyBrukerKortMock: vi.fn(),
  findManyButikkMock: vi.fn(),
  krevSesjonMock: vi.fn(),
  hentAktivSatsMock: vi.fn(),
  ForKjopFormMock: vi.fn<(props: ForKjopFormProps) => null>(() => null),
}));

vi.mock('../src/app/db', () => ({
  db: {
    brukerProfil: { findUnique: findUniqueBrukerProfilMock },
    brukerKort: { findMany: findManyBrukerKortMock },
    butikk: { findMany: findManyButikkMock },
  },
}));

vi.mock('../src/app/krev-sesjon', () => ({
  krevSesjon: krevSesjonMock,
}));

// Samme KORT_KODE_TIL_SATS_KILDE/TRUMF_SATS_KILDE-verdier som den faktiske
// registrer-kjop/sats.ts (ingen database-avhengighet i selve konstantene,
// men hentAktivSats() mockes siden den bruker db).
vi.mock('../src/app/registrer-kjop/sats', () => ({
  hentAktivSats: hentAktivSatsMock,
  KORT_KODE_TIL_SATS_KILDE: {
    'amex-elite': 'SAS Amex Elite',
    'mastercard-premium': 'SAS Mastercard Premium',
  },
  TRUMF_SATS_KILDE: 'Trumf',
}));

vi.mock('../src/app/(app)/for-kjop/for-kjop-form', () => ({
  default: ForKjopFormMock,
}));

function sats(verdi: number) {
  return { verdi: { toNumber: () => verdi } };
}

describe('ForKjopSide (spec-4-2)', () => {
  beforeEach(() => {
    findUniqueBrukerProfilMock.mockReset();
    findManyBrukerKortMock.mockReset();
    findManyButikkMock.mockReset();
    krevSesjonMock.mockReset();
    hentAktivSatsMock.mockReset();
    ForKjopFormMock.mockClear();

    krevSesjonMock.mockResolvedValue({ user: { id: 'bruker-1' } });
    findManyButikkMock.mockResolvedValue([
      { navn: 'KIWI', amexGodtas: true },
      { navn: 'MENY', amexGodtas: true },
    ]);
    findUniqueBrukerProfilMock.mockResolvedValue({ trumfKoblet: true });

    // Rekkefølgen page.tsx kaller hentAktivSats i spiller ingen rolle her —
    // mocket på (kilde, poengtype) i stedet for kall-nummer.
    hentAktivSatsMock.mockImplementation((kilde: string, poengtype: string) => {
      if (kilde === 'SAS Amex Elite' && poengtype === 'KORTPOENG') return Promise.resolve(sats(20));
      if (kilde === 'SAS Mastercard Premium' && poengtype === 'KORTPOENG') return Promise.resolve(sats(15));
      if (kilde === 'Trumf' && poengtype === 'TRUMF_BONUS') return Promise.resolve(sats(1));
      if (kilde === 'Trumf' && poengtype === 'TRUMF_TIL_EUROBONUS') return Promise.resolve(sats(13.5));
      return Promise.resolve(null);
    });
  });

  it('krever bare krevSesjon (ikke krevFullfortOppsett — allerede sjekket av (app)/layout.tsx)', async () => {
    findManyBrukerKortMock.mockResolvedValueOnce([]);

    renderToStaticMarkup(await ForKjopSide());

    expect(krevSesjonMock).toHaveBeenCalledOnce();
  });

  it('sender riktig kort-liste (navn/kode/satsPer100Kr), butikker, trumfSatser og trumfKoblet til ForKjopForm', async () => {
    findManyBrukerKortMock.mockResolvedValueOnce([
      { kort: { id: 'amex-id', kode: 'amex-elite', navn: 'Amex Elite' } },
      { kort: { id: 'mc-id', kode: 'mastercard-premium', navn: 'Mastercard Premium' } },
    ]);

    renderToStaticMarkup(await ForKjopSide());

    expect(ForKjopFormMock).toHaveBeenCalledOnce();
    const props = ForKjopFormMock.mock.calls[0][0];

    expect(props.kort).toEqual([
      { kortId: 'amex-id', navn: 'Amex Elite', kode: 'amex-elite', satsPer100Kr: 20 },
      { kortId: 'mc-id', navn: 'Mastercard Premium', kode: 'mastercard-premium', satsPer100Kr: 15 },
    ]);
    expect(props.butikker).toEqual([
      { navn: 'KIWI', amexGodtas: true },
      { navn: 'MENY', amexGodtas: true },
    ]);
    expect(props.trumfSatser).toEqual({ trumfBonusSatsPer100Kr: 1, trumfTilEurobonusSatsPoengPerKrone: 13.5 });
    expect(props.trumfKoblet).toBe(true);
  });

  it('Aldri: bruker den vanlige TRUMF_BONUS-satsen, henter ALDRI TRUMF_BONUS_TRIPPEL', async () => {
    findManyBrukerKortMock.mockResolvedValueOnce([]);

    await ForKjopSide();

    expect(hentAktivSatsMock).toHaveBeenCalledWith('Trumf', 'TRUMF_BONUS');
    expect(hentAktivSatsMock).not.toHaveBeenCalledWith('Trumf', 'TRUMF_BONUS_TRIPPEL');
  });

  // Review-triage (Story 4.2, patch 3, edge-case-hunter): `beregnAnbefaltKort`s
  // "først i listen vinner ved uavgjort"-regel krever en DETERMINISTISK
  // rekkefølge fra databasen — Postgres garanterer ingen stabil rekkefølge
  // uten `orderBy`.
  it('patch 3: brukerKort.findMany() har en deterministisk orderBy (kort.navn asc), ikke implisitt DB-rekkefølge', async () => {
    findManyBrukerKortMock.mockResolvedValueOnce([]);

    await ForKjopSide();

    expect(findManyBrukerKortMock).toHaveBeenCalledWith(
      expect.objectContaining({ orderBy: { kort: { navn: 'asc' } } }),
    );
  });

  it('fail gracefully (skal ikke skje): et kort uten gyldig sats utelates fra kandidatlisten i stedet for å krasje', async () => {
    findManyBrukerKortMock.mockResolvedValueOnce([
      { kort: { id: 'amex-id', kode: 'amex-elite', navn: 'Amex Elite' } },
    ]);
    hentAktivSatsMock.mockImplementation((kilde: string, poengtype: string) => {
      if (kilde === 'Trumf' && poengtype === 'TRUMF_BONUS') return Promise.resolve(sats(1));
      if (kilde === 'Trumf' && poengtype === 'TRUMF_TIL_EUROBONUS') return Promise.resolve(sats(13.5));
      return Promise.resolve(null); // Amex-kortpoeng-satsen mangler uventet.
    });

    renderToStaticMarkup(await ForKjopSide());

    const props = ForKjopFormMock.mock.calls[0][0];
    expect(props.kort).toEqual([]);
  });

  // Review-triage (Story 4.2, patch 7, verification-gap): den opprinnelige
  // testen over beviser bare "ett kort uten sats -> tom liste", IKKE at
  // filteret er SELEKTIVT — et GYLDIG kort skal overleve side ved side med
  // et kort som mangler sats.
  it('patch 7: TO kort, bare ÉN mangler gyldig sats -> nøyaktig det gyldige kortet overlever i props.kort', async () => {
    findManyBrukerKortMock.mockResolvedValueOnce([
      { kort: { id: 'amex-id', kode: 'amex-elite', navn: 'Amex Elite' } },
      { kort: { id: 'mc-id', kode: 'mastercard-premium', navn: 'Mastercard Premium' } },
    ]);
    hentAktivSatsMock.mockImplementation((kilde: string, poengtype: string) => {
      if (kilde === 'SAS Mastercard Premium' && poengtype === 'KORTPOENG') return Promise.resolve(sats(15));
      if (kilde === 'Trumf' && poengtype === 'TRUMF_BONUS') return Promise.resolve(sats(1));
      if (kilde === 'Trumf' && poengtype === 'TRUMF_TIL_EUROBONUS') return Promise.resolve(sats(13.5));
      return Promise.resolve(null); // Amex-kortpoeng-satsen mangler uventet, Mastercards finnes.
    });

    renderToStaticMarkup(await ForKjopSide());

    const props = ForKjopFormMock.mock.calls[0][0];
    expect(props.kort).toEqual([
      { kortId: 'mc-id', navn: 'Mastercard Premium', kode: 'mastercard-premium', satsPer100Kr: 15 },
    ]);
  });

  it('fail gracefully (skal ikke skje): manglende Trumf-sats(er) gir trumfSatser: null i stedet for å krasje', async () => {
    findManyBrukerKortMock.mockResolvedValueOnce([]);
    hentAktivSatsMock.mockImplementation((kilde: string, poengtype: string) => {
      if (kilde === 'SAS Amex Elite' && poengtype === 'KORTPOENG') return Promise.resolve(sats(20));
      if (kilde === 'SAS Mastercard Premium' && poengtype === 'KORTPOENG') return Promise.resolve(sats(15));
      return Promise.resolve(null); // begge Trumf-satsene mangler.
    });

    renderToStaticMarkup(await ForKjopSide());

    const props = ForKjopFormMock.mock.calls[0][0];
    expect(props.trumfSatser).toBeNull();
  });

  // Review-triage (Story 4.2, patch 8, samme mønster som hjem-page.test.ts'
  // tilsvarende patch for Story 3.2): testen over dekker bare "BEGGE Trumf-
  // satsene mangler" — koden bruker `&&`, så akkurat ÉN manglende sats må
  // dekkes separat for at en fremtidig `||`-bug (eller omvendt betingelse)
  // faktisk fanges.
  it('patch 8: akkurat ÉN manglende Trumf-sats (TRUMF_TIL_EUROBONUS) gir også trumfSatser: null', async () => {
    findManyBrukerKortMock.mockResolvedValueOnce([]);
    hentAktivSatsMock.mockImplementation((kilde: string, poengtype: string) => {
      if (kilde === 'SAS Amex Elite' && poengtype === 'KORTPOENG') return Promise.resolve(sats(20));
      if (kilde === 'SAS Mastercard Premium' && poengtype === 'KORTPOENG') return Promise.resolve(sats(15));
      if (kilde === 'Trumf' && poengtype === 'TRUMF_BONUS') return Promise.resolve(sats(1));
      return Promise.resolve(null); // bare TRUMF_TIL_EUROBONUS mangler.
    });

    renderToStaticMarkup(await ForKjopSide());

    const props = ForKjopFormMock.mock.calls[0][0];
    expect(props.trumfSatser).toBeNull();
  });

  it('trumfKoblet: false på profilen videreføres som false til ForKjopForm', async () => {
    findManyBrukerKortMock.mockResolvedValueOnce([]);
    findUniqueBrukerProfilMock.mockResolvedValueOnce({ trumfKoblet: false });

    renderToStaticMarkup(await ForKjopSide());

    const props = ForKjopFormMock.mock.calls[0][0];
    expect(props.trumfKoblet).toBe(false);
  });

  it('fail gracefully (skal ikke skje): brukerProfil mangler uventet -> trumfKoblet false i stedet for å krasje', async () => {
    findManyBrukerKortMock.mockResolvedValueOnce([]);
    findUniqueBrukerProfilMock.mockResolvedValueOnce(null);

    renderToStaticMarkup(await ForKjopSide());

    const props = ForKjopFormMock.mock.calls[0][0];
    expect(props.trumfKoblet).toBe(false);
  });
});
