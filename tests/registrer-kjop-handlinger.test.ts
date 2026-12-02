import { beforeEach, describe, expect, it, vi } from 'vitest';
import { lagreKjop } from '../src/app/registrer-kjop/handlinger';

// AR-6 / FR-8 / FR-12 / FR-14: lagreKjop() uten database — mocker db og
// krevSesjon (samme mønster som tests/app-layout.test.ts) og kjører de
// reelle, ubarberte domain-funksjonene (beregnKortpoeng/
// beregnTrumfBonusOre/beregnTrumfPoeng) og parserKronerTilOre. Tallene i
// de to første testene er hentet rett fra docs/vedlegg-satser.mds
// testtabell rad 1 og 3 (samme kilde som tests/domain/kortpoeng.test.ts og
// tests/domain/trumf.test.ts bruker).
const {
  findManyBrukerKortMock,
  findUniqueButikkMock,
  findUniqueSatsMock,
  transactionMock,
  txKjopCreateMock,
  txPoengtransaksjonCreateManyMock,
  krevSesjonMock,
} = vi.hoisted(() => ({
  findManyBrukerKortMock: vi.fn(),
  findUniqueButikkMock: vi.fn(),
  findUniqueSatsMock: vi.fn(),
  transactionMock: vi.fn(),
  txKjopCreateMock: vi.fn(),
  txPoengtransaksjonCreateManyMock: vi.fn(),
  krevSesjonMock: vi.fn(),
}));

vi.mock('../src/app/db', () => ({
  db: {
    brukerKort: { findMany: findManyBrukerKortMock },
    butikk: { findFirst: findUniqueButikkMock },
    sats: { findUnique: findUniqueSatsMock },
    $transaction: transactionMock,
  },
}));

vi.mock('../src/app/krev-sesjon', () => ({
  krevSesjon: krevSesjonMock,
}));

// Satsene fra prisma/seed.tys SATS_SEED (samme verdier), oppslått på
// samme `kilde_poengtype`-sammensatte nøkkel som seeden selv bruker.
const SATS_DATA: Record<string, { id: string; verdi: number }> = {
  'SAS Amex Elite|KORTPOENG': { id: 'sats-amex-elite', verdi: 20 },
  'SAS Mastercard Premium|KORTPOENG': { id: 'sats-mcp', verdi: 15 },
  'Trumf|TRUMF_BONUS': { id: 'sats-trumf-bonus', verdi: 1 },
  'Trumf|TRUMF_BONUS_TRIPPEL': { id: 'sats-trumf-trippel', verdi: 3 },
  'Trumf|TRUMF_TIL_EUROBONUS': { id: 'sats-trumf-eurobonus', verdi: 13.5 },
};

// De ni Trumf-butikkene (BUTIKK_SEED) — bare navnet trengs her.
const TRUMF_BUTIKKER = [
  'MENY',
  'KIWI',
  'SPAR',
  'Joker',
  'CC Mat',
  "Jacob's",
  'Lerøy Mat',
  'Nærbutikken',
  'Gigaboks',
];

const BRUKER_KORT = [
  { kortId: 'kort-amex-elite', kort: { kode: 'amex-elite', navn: 'Amex Elite' } },
  { kortId: 'kort-mcp', kort: { kode: 'mastercard-premium', navn: 'Mastercard Premium' } },
];

describe('lagreKjop (AR-6, FR-8, FR-12, FR-14, FR-16)', () => {
  beforeEach(() => {
    findManyBrukerKortMock.mockReset();
    findUniqueButikkMock.mockReset();
    findUniqueSatsMock.mockReset();
    transactionMock.mockReset();
    txKjopCreateMock.mockReset();
    txPoengtransaksjonCreateManyMock.mockReset();
    krevSesjonMock.mockReset();

    krevSesjonMock.mockResolvedValue({ user: { id: 'bruker-1' } });
    findManyBrukerKortMock.mockResolvedValue(BRUKER_KORT);

    findUniqueButikkMock.mockImplementation(
      async ({ where }: { where: { navn: { equals: string; mode: string } } }) => {
        const navn = where.navn.equals;
        // Case-insensitivt oppslag, samme `mode: 'insensitive'` som den
        // reelle Prisma-kallet bruker — "kiwi" skal matche "KIWI".
        const treff = TRUMF_BUTIKKER.find((b) => b.toLowerCase() === navn.toLowerCase());
        return treff ? { id: 'butikk-1', navn: treff, amexGodtas: true } : null;
      },
    );

    findUniqueSatsMock.mockImplementation(
      async ({ where }: { where: { kilde_poengtype: { kilde: string; poengtype: string } } }) => {
        const data = SATS_DATA[`${where.kilde_poengtype.kilde}|${where.kilde_poengtype.poengtype}`];
        if (!data) {
          return null;
        }
        return { id: data.id, gyldigTil: null, verdi: { toNumber: () => data.verdi } };
      },
    );

    txKjopCreateMock.mockResolvedValue({ id: 'kjop-1' });
    txPoengtransaksjonCreateManyMock.mockResolvedValue({ count: 2 });
    transactionMock.mockImplementation(async (fn: (tx: unknown) => Promise<unknown>) =>
      fn({
        kjop: { create: txKjopCreateMock },
        poengtransaksjon: { createMany: txPoengtransaksjonCreateManyMock },
      }),
    );
  });

  it('gyldig kjøp, Trumf-butikk, vanlig dag: 90 kortpoeng, ca. 60 Trumf-poeng (vedlegg rad 1)', async () => {
    const resultat = await lagreKjop({
      belop: '450',
      butikkNavn: 'KIWI',
      kortId: 'kort-amex-elite',
      dato: '2026-12-02', // onsdag
      trippelTrumf: false,
    });

    expect(resultat).toEqual({
      ok: true,
      poengfordeling: { kortpoeng: 90, trumfPoeng: 60, trumfStottet: true },
    });

    expect(txKjopCreateMock).toHaveBeenCalledWith({
      data: {
        brukerId: 'bruker-1',
        belopOre: 45000,
        butikk: 'KIWI',
        kortId: 'kort-amex-elite',
        kjopsdato: new Date('2026-12-02T00:00:00.000Z'),
        trippelTrumf: false,
      },
    });

    expect(txPoengtransaksjonCreateManyMock).toHaveBeenCalledWith({
      data: [
        { kjopId: 'kjop-1', kilde: 'KORT', poeng: 90, satsId: 'sats-amex-elite', trumfKronerOre: null },
        { kjopId: 'kjop-1', kilde: 'TRUMF', poeng: 60, satsId: 'sats-trumf-bonus', trumfKronerOre: 450 },
      ],
    });
  });

  it('UX-DR15: norsk komma-desimal beløp ("450,50") parses til 45050 øre og riktige poeng', async () => {
    const resultat = await lagreKjop({
      belop: '450,50',
      butikkNavn: 'KIWI',
      kortId: 'kort-amex-elite',
      dato: '2026-12-02', // onsdag
      trippelTrumf: false,
    });

    // floor(45050 øre × 20 / 10 000) = floor(90.1) = 90 kortpoeng. Trumf:
    // floor(45050×1/100) = 450 Trumf-kroner-øre, floor(450×13.5/100) = 60
    // Trumf-poeng.
    expect(resultat).toEqual({
      ok: true,
      poengfordeling: { kortpoeng: 90, trumfPoeng: 60, trumfStottet: true },
    });

    expect(txKjopCreateMock).toHaveBeenCalledWith({
      data: expect.objectContaining({ belopOre: 45050 }),
    });

    expect(txPoengtransaksjonCreateManyMock).toHaveBeenCalledWith({
      data: [
        { kjopId: 'kjop-1', kilde: 'KORT', poeng: 90, satsId: 'sats-amex-elite', trumfKronerOre: null },
        { kjopId: 'kjop-1', kilde: 'TRUMF', poeng: 60, satsId: 'sats-trumf-bonus', trumfKronerOre: 450 },
      ],
    });
  });

  it('gyldig kjøp, Trippel-Trumf-torsdag: 67 kortpoeng, ca. 182 Trumf-poeng (vedlegg rad 3)', async () => {
    const resultat = await lagreKjop({
      belop: '450',
      butikkNavn: 'KIWI',
      kortId: 'kort-mcp',
      dato: '2026-11-26', // torsdag (samme ukedag som 2026-12-03, men ikke i fremtiden)
      trippelTrumf: true,
    });

    expect(resultat).toEqual({
      ok: true,
      poengfordeling: { kortpoeng: 67, trumfPoeng: 182, trumfStottet: true },
    });

    expect(txKjopCreateMock).toHaveBeenCalledWith({
      data: expect.objectContaining({ trippelTrumf: true }),
    });

    expect(txPoengtransaksjonCreateManyMock).toHaveBeenCalledWith({
      data: [
        { kjopId: 'kjop-1', kilde: 'KORT', poeng: 67, satsId: 'sats-mcp', trumfKronerOre: null },
        {
          kjopId: 'kjop-1',
          kilde: 'TRUMF',
          poeng: 182,
          satsId: 'sats-trumf-trippel',
          trumfKronerOre: 1350,
        },
      ],
    });
  });

  it('butikk utenfor de ni: kortpoeng regnes, Trumf-del er 0, satsId null, trumfStottet false', async () => {
    const resultat = await lagreKjop({
      belop: '99',
      butikkNavn: 'Rema 1000',
      kortId: 'kort-amex-elite',
      dato: '2026-12-02',
      trippelTrumf: false,
    });

    expect(resultat).toEqual({
      ok: true,
      poengfordeling: { kortpoeng: 19, trumfPoeng: 0, trumfStottet: false },
    });

    expect(txPoengtransaksjonCreateManyMock).toHaveBeenCalledWith({
      data: [
        { kjopId: 'kjop-1', kilde: 'KORT', poeng: 19, satsId: 'sats-amex-elite', trumfKronerOre: null },
        { kjopId: 'kjop-1', kilde: 'TRUMF', poeng: 0, satsId: null, trumfKronerOre: null },
      ],
    });
  });

  it('serveren re-validerer Trippel-Trumf: tvinges til vanlig sats når datoen ikke er en torsdag', async () => {
    const resultat = await lagreKjop({
      belop: '450',
      butikkNavn: 'KIWI',
      kortId: 'kort-mcp',
      dato: '2026-12-02', // onsdag — IKKE torsdag, selv om klienten sender trippelTrumf: true
      trippelTrumf: true,
    });

    expect(resultat).toEqual({
      ok: true,
      poengfordeling: { kortpoeng: 67, trumfPoeng: 60, trumfStottet: true },
    });

    expect(txKjopCreateMock).toHaveBeenCalledWith({
      data: expect.objectContaining({ trippelTrumf: false }),
    });
  });

  it('ugyldig beløp ("abc"): feltfeil, ingenting lagret', async () => {
    const resultat = await lagreKjop({
      belop: 'abc',
      butikkNavn: 'KIWI',
      kortId: 'kort-amex-elite',
      dato: '2026-12-02',
      trippelTrumf: false,
    });

    expect(resultat).toEqual({ ok: false, feil: { belop: 'Oppgi et gyldig beløp (0 eller mer).' } });
    expect(transactionMock).not.toHaveBeenCalled();
  });

  it('ugyldig beløp ("-50"): feltfeil, ingenting lagret', async () => {
    const resultat = await lagreKjop({
      belop: '-50',
      butikkNavn: 'KIWI',
      kortId: 'kort-amex-elite',
      dato: '2026-12-02',
      trippelTrumf: false,
    });

    expect(resultat).toEqual({ ok: false, feil: { belop: 'Oppgi et gyldig beløp (0 eller mer).' } });
    expect(transactionMock).not.toHaveBeenCalled();
  });

  it('0 kr (grensetilfelle) er gyldig: 0 kortpoeng, 0 Trumf-poeng', async () => {
    const resultat = await lagreKjop({
      belop: '0',
      butikkNavn: 'KIWI',
      kortId: 'kort-amex-elite',
      dato: '2026-12-02',
      trippelTrumf: false,
    });

    expect(resultat).toEqual({
      ok: true,
      poengfordeling: { kortpoeng: 0, trumfPoeng: 0, trumfStottet: true },
    });
  });

  it('ugyldig kort (ikke brukerens): feltfeil, ingenting lagret', async () => {
    const resultat = await lagreKjop({
      belop: '450',
      butikkNavn: 'KIWI',
      kortId: 'kort-ukjent',
      dato: '2026-12-02',
      trippelTrumf: false,
    });

    expect(resultat).toEqual({ ok: false, feil: { kort: 'Ugyldig kort.' } });
    expect(transactionMock).not.toHaveBeenCalled();
  });

  it('ugyldig dato: feltfeil, ingenting lagret', async () => {
    const resultat = await lagreKjop({
      belop: '450',
      butikkNavn: 'KIWI',
      kortId: 'kort-amex-elite',
      dato: 'ikke-en-dato',
      trippelTrumf: false,
    });

    expect(resultat).toEqual({ ok: false, feil: { dato: 'Oppgi en gyldig dato.' } });
    expect(transactionMock).not.toHaveBeenCalled();
  });

  it('tom butikk: feltfeil, ingenting lagret', async () => {
    const resultat = await lagreKjop({
      belop: '450',
      butikkNavn: '   ',
      kortId: 'kort-amex-elite',
      dato: '2026-12-02',
      trippelTrumf: false,
    });

    expect(resultat).toEqual({ ok: false, feil: { butikk: 'Oppgi butikk.' } });
    expect(transactionMock).not.toHaveBeenCalled();
  });

  it('uventet databasefeil under transaksjonen returneres som { ok: false, feil }, aldri kastet', async () => {
    transactionMock.mockRejectedValueOnce(new Error('nettverksfeil'));

    const resultat = await lagreKjop({
      belop: '450',
      butikkNavn: 'KIWI',
      kortId: 'kort-amex-elite',
      dato: '2026-12-02',
      trippelTrumf: false,
    });

    expect(resultat).toEqual({ ok: false, feil: { generell: 'Noe gikk feil. Prøv igjen.' } });
  });
});
