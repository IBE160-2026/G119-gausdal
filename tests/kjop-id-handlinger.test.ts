import { beforeEach, describe, expect, it, vi } from 'vitest';
import { Prisma } from '@prisma/client';
import { redigerKjop, slettKjop } from '../src/app/(app)/kjop/[id]/handlinger';

// Spec-2-6 (FR-10, AR-6, NFR-9/AR-8): redigerKjop()/slettKjop() uten
// database — mocker db og krevSesjon (samme mønster som
// tests/registrer-kjop-handlinger.test.ts). Satsene/butikkene speiler
// SATS_SEED/BUTIKK_SEED, samme tallgrunnlag som den testfila bruker, slik
// at "aktiv sats hentes på nytt" kan verifiseres mot kjente forventede
// poengsummer.
const {
  findUniqueKjopMock,
  deleteKjopMock,
  findManyBrukerKortMock,
  findUniqueKortMock,
  findUniqueButikkMock,
  findUniqueSatsMock,
  transactionMock,
  txKjopUpdateMock,
  txPoengtransaksjonDeleteManyMock,
  txPoengtransaksjonCreateManyMock,
  krevSesjonMock,
  kallRekkefolge,
} = vi.hoisted(() => ({
  findUniqueKjopMock: vi.fn(),
  deleteKjopMock: vi.fn(),
  findManyBrukerKortMock: vi.fn(),
  findUniqueKortMock: vi.fn(),
  findUniqueButikkMock: vi.fn(),
  findUniqueSatsMock: vi.fn(),
  transactionMock: vi.fn(),
  txKjopUpdateMock: vi.fn(),
  txPoengtransaksjonDeleteManyMock: vi.fn(),
  txPoengtransaksjonCreateManyMock: vi.fn(),
  krevSesjonMock: vi.fn(),
  // Patch 9: delt array som bevis-dokumenterer FAKTISK kallrekkefølge
  // (deleteMany FØR createMany) — en ren "ble begge kalt"-sjekk ville
  // bestått selv om produksjonskoden byttet om dem.
  kallRekkefolge: [] as string[],
}));

vi.mock('../src/app/db', () => ({
  db: {
    kjop: { findUnique: findUniqueKjopMock, delete: deleteKjopMock },
    kort: { findUnique: findUniqueKortMock },
    brukerKort: { findMany: findManyBrukerKortMock },
    butikk: { findFirst: findUniqueButikkMock },
    sats: { findUnique: findUniqueSatsMock },
    $transaction: transactionMock,
  },
}));

vi.mock('../src/app/krev-sesjon', () => ({
  krevSesjon: krevSesjonMock,
}));

// Samme satser som tests/registrer-kjop-handlinger.test.ts (SATS_SEED).
const SATS_DATA: Record<string, { id: string; verdi: number }> = {
  'SAS Amex Elite|KORTPOENG': { id: 'sats-amex-elite', verdi: 20 },
  'SAS Mastercard Premium|KORTPOENG': { id: 'sats-mcp', verdi: 15 },
  'Trumf|TRUMF_BONUS': { id: 'sats-trumf-bonus', verdi: 1 },
  'Trumf|TRUMF_BONUS_TRIPPEL': { id: 'sats-trumf-trippel', verdi: 3 },
  'Trumf|TRUMF_TIL_EUROBONUS': { id: 'sats-trumf-eurobonus', verdi: 13.5 },
};

// Nyere Amex Elite-sats, brukt til å bekrefte at redigerKjop() slår opp
// AKTIV sats PÅ NYTT i stedet for å gjenbruke kjøpets gamle satsId
// (spec-2-6 I/O-matrise: "Sats endret siden lagring").
const NY_AMEX_ELITE_SATS = { id: 'sats-amex-elite-ny', verdi: 25 };

// Patch 10: nyere Trumf-bonus-sats, for å dekke "sats endret siden
// lagring" for TRUMF-delen (den eksisterende testen isolerte bevisst bare
// KORTPOENG-delen med en butikk utenfor de ni).
const NY_TRUMF_BONUS_SATS = { id: 'sats-trumf-bonus-ny', verdi: 5 };

const TRUMF_BUTIKKER = ['MENY', 'KIWI', 'SPAR', 'Joker', 'CC Mat', "Jacob's", 'Lerøy Mat', 'Nærbutikken', 'Gigaboks'];

const BRUKER_KORT = [
  { kortId: 'kort-amex-elite', kort: { kode: 'amex-elite', navn: 'Amex Elite' } },
  { kortId: 'kort-mcp', kort: { kode: 'mastercard-premium', navn: 'Mastercard Premium' } },
];

function settOppStandardMocks() {
  krevSesjonMock.mockResolvedValue({ user: { id: 'bruker-1' } });
  findManyBrukerKortMock.mockResolvedValue(BRUKER_KORT);

  findUniqueButikkMock.mockImplementation(
    async ({ where }: { where: { navn: { equals: string; mode: string } } }) => {
      const navn = where.navn.equals;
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

  txKjopUpdateMock.mockResolvedValue({ id: 'kjop-1' });
  txPoengtransaksjonDeleteManyMock.mockImplementation(async () => {
    kallRekkefolge.push('deleteMany');
    return { count: 2 };
  });
  txPoengtransaksjonCreateManyMock.mockImplementation(async () => {
    kallRekkefolge.push('createMany');
    return { count: 2 };
  });
  transactionMock.mockImplementation(async (fn: (tx: unknown) => Promise<unknown>) =>
    fn({
      kjop: { update: txKjopUpdateMock },
      poengtransaksjon: {
        deleteMany: txPoengtransaksjonDeleteManyMock,
        createMany: txPoengtransaksjonCreateManyMock,
      },
    }),
  );
}

describe('redigerKjop (spec-2-6: FR-10, AR-6, NFR-9/AR-8)', () => {
  beforeEach(() => {
    findUniqueKjopMock.mockReset();
    deleteKjopMock.mockReset();
    findManyBrukerKortMock.mockReset();
    findUniqueKortMock.mockReset();
    findUniqueButikkMock.mockReset();
    findUniqueSatsMock.mockReset();
    transactionMock.mockReset();
    txKjopUpdateMock.mockReset();
    txPoengtransaksjonDeleteManyMock.mockReset();
    txPoengtransaksjonCreateManyMock.mockReset();
    krevSesjonMock.mockReset();
    kallRekkefolge.length = 0;

    settOppStandardMocks();
  });

  it('gyldig redigering: oppdaterer Kjop, sletter gamle Poengtransaksjoner, lager nye med aktiv sats (deleteMany FØR createMany)', async () => {
    findUniqueKjopMock.mockResolvedValueOnce({ id: 'kjop-1', brukerId: 'bruker-1', kortId: 'kort-amex-elite' });

    const resultat = await redigerKjop('kjop-1', {
      belop: '500',
      butikkNavn: 'KIWI',
      kortId: 'kort-amex-elite',
      dato: '2026-12-02', // onsdag
      trippelTrumf: false,
    });

    expect(resultat).toEqual({
      ok: true,
      poengfordeling: { kortpoeng: 100, trumfPoeng: 67, trumfStottet: true },
    });

    expect(findUniqueKjopMock).toHaveBeenCalledWith({ where: { id: 'kjop-1' } });
    // Patch 8 (forsvar-i-dybden): brukerId i selve where-filteret, i
    // tillegg til den separate eierskaps-sjekken.
    expect(txKjopUpdateMock).toHaveBeenCalledWith({
      where: { id: 'kjop-1', brukerId: 'bruker-1' },
      data: {
        belopOre: 50000,
        butikk: 'KIWI',
        kortId: 'kort-amex-elite',
        kjopsdato: new Date('2026-12-02T00:00:00.000Z'),
        trippelTrumf: false,
      },
    });
    expect(txPoengtransaksjonDeleteManyMock).toHaveBeenCalledWith({ where: { kjopId: 'kjop-1' } });
    expect(txPoengtransaksjonCreateManyMock).toHaveBeenCalledWith({
      data: [
        { kjopId: 'kjop-1', kilde: 'KORT', poeng: 100, satsId: 'sats-amex-elite', trumfKronerOre: null },
        { kjopId: 'kjop-1', kilde: 'TRUMF', poeng: 67, satsId: 'sats-trumf-bonus', trumfKronerOre: 500 },
      ],
    });
    // Patch 9: faktisk bevis på rekkefølgen, ikke bare at begge ble kalt —
    // et ombytte her ville i en ekte transaksjon slettet de NYE radene.
    expect(kallRekkefolge).toEqual(['deleteMany', 'createMany']);
  });

  it('sats endret siden lagring (KORTPOENG): redigering bruker DEN NYE aktive satsen, ikke kjøpets gamle satsId', async () => {
    findUniqueKjopMock.mockResolvedValueOnce({ id: 'kjop-1', brukerId: 'bruker-1', kortId: 'kort-amex-elite' });
    // Simulerer at Amex Elite-satsen er oppdatert i SATS_SEED siden kjøpet
    // ble lagret (kjøpets gamle Poengtransaksjon pekte på en annen satsId
    // enn den som nå er aktiv).
    findUniqueSatsMock.mockImplementation(
      async ({ where }: { where: { kilde_poengtype: { kilde: string; poengtype: string } } }) => {
        if (where.kilde_poengtype.kilde === 'SAS Amex Elite') {
          return { id: NY_AMEX_ELITE_SATS.id, gyldigTil: null, verdi: { toNumber: () => NY_AMEX_ELITE_SATS.verdi } };
        }
        const data = SATS_DATA[`${where.kilde_poengtype.kilde}|${where.kilde_poengtype.poengtype}`];
        if (!data) {
          return null;
        }
        return { id: data.id, gyldigTil: null, verdi: { toNumber: () => data.verdi } };
      },
    );

    const resultat = await redigerKjop('kjop-1', {
      belop: '450',
      butikkNavn: 'Rema 1000', // utenfor de ni — isolerer kort-sats-sjekken
      kortId: 'kort-amex-elite',
      dato: '2026-12-02',
      trippelTrumf: false,
    });

    expect(resultat).toEqual({
      ok: true,
      poengfordeling: { kortpoeng: Math.floor((45000 * 25) / 10000), trumfPoeng: 0, trumfStottet: false },
    });

    expect(txPoengtransaksjonCreateManyMock).toHaveBeenCalledWith({
      data: [
        {
          kjopId: 'kjop-1',
          kilde: 'KORT',
          poeng: Math.floor((45000 * 25) / 10000),
          satsId: NY_AMEX_ELITE_SATS.id,
          trumfKronerOre: null,
        },
        { kjopId: 'kjop-1', kilde: 'TRUMF', poeng: 0, satsId: null, trumfKronerOre: null },
      ],
    });
  });

  it('sats endret siden lagring (TRUMF): redigering bruker DEN NYE aktive Trumf-bonus-satsen', async () => {
    findUniqueKjopMock.mockResolvedValueOnce({ id: 'kjop-1', brukerId: 'bruker-1', kortId: 'kort-amex-elite' });
    // Simulerer at TRUMF_BONUS-satsen er oppdatert siden kjøpet ble lagret
    // — KORTPOENG-satsen er uendret her, slik at denne testen isolerer
    // Trumf-delen (motsatt av testen over, som isolerer KORTPOENG-delen).
    findUniqueSatsMock.mockImplementation(
      async ({ where }: { where: { kilde_poengtype: { kilde: string; poengtype: string } } }) => {
        if (where.kilde_poengtype.kilde === 'Trumf' && where.kilde_poengtype.poengtype === 'TRUMF_BONUS') {
          return { id: NY_TRUMF_BONUS_SATS.id, gyldigTil: null, verdi: { toNumber: () => NY_TRUMF_BONUS_SATS.verdi } };
        }
        const data = SATS_DATA[`${where.kilde_poengtype.kilde}|${where.kilde_poengtype.poengtype}`];
        if (!data) {
          return null;
        }
        return { id: data.id, gyldigTil: null, verdi: { toNumber: () => data.verdi } };
      },
    );

    const resultat = await redigerKjop('kjop-1', {
      belop: '450',
      butikkNavn: 'KIWI', // Trumf-støttet butikk
      kortId: 'kort-amex-elite',
      dato: '2026-12-02', // onsdag — ikke Trippel-Trumf
      trippelTrumf: false,
    });

    // belopOre 45000: kortpoeng = floor(45000*20/10000) = 90 (uendret sats).
    // trumfKronerOre = floor(45000*5/100) = 2250 (NY sats, var 1 → 450).
    // trumfPoeng = floor(2250*13.5/100) = 303.
    expect(resultat).toEqual({
      ok: true,
      poengfordeling: { kortpoeng: 90, trumfPoeng: 303, trumfStottet: true },
    });

    expect(txPoengtransaksjonCreateManyMock).toHaveBeenCalledWith({
      data: [
        { kjopId: 'kjop-1', kilde: 'KORT', poeng: 90, satsId: 'sats-amex-elite', trumfKronerOre: null },
        {
          kjopId: 'kjop-1',
          kilde: 'TRUMF',
          poeng: 303,
          satsId: NY_TRUMF_BONUS_SATS.id,
          trumfKronerOre: 2250,
        },
      ],
    });
  });

  it('Patch 1: brukeren har byttet bort fra kjøpets opprinnelige kort — redigering av ET ANNET felt (beløp) lykkes fortsatt', async () => {
    // Kjøpets opprinnelige kort ('kort-gammelt') finnes IKKE i
    // BRUKER_KORT (brukeren har kjørt et nytt /oppsett-gjennomløp som
    // erstattet hele settet) — uten Patch 1 ville dette feilet permanent
    // med "Ugyldig kort.", selv når brukeren bare endrer beløpet og lar
    // kort-feltet stå uendret (slik RedigerKjopForm forhåndsutfyller det).
    findUniqueKjopMock.mockResolvedValueOnce({ id: 'kjop-1', brukerId: 'bruker-1', kortId: 'kort-gammelt' });
    findUniqueKortMock.mockResolvedValueOnce({ id: 'kort-gammelt', kode: 'amex-elite', navn: 'Amex Elite (gammel)' });

    const resultat = await redigerKjop('kjop-1', {
      belop: '500', // det eneste feltet som faktisk endres
      butikkNavn: 'KIWI',
      kortId: 'kort-gammelt', // uendret — samme kort kjøpet alltid hadde
      dato: '2026-12-02',
      trippelTrumf: false,
    });

    expect(resultat).toEqual({
      ok: true,
      poengfordeling: { kortpoeng: 100, trumfPoeng: 67, trumfStottet: true },
    });
    expect(findUniqueKortMock).toHaveBeenCalledWith({ where: { id: 'kort-gammelt' } });
    expect(txKjopUpdateMock).toHaveBeenCalledWith({
      where: { id: 'kjop-1', brukerId: 'bruker-1' },
      data: expect.objectContaining({ kortId: 'kort-gammelt', belopOre: 50000 }),
    });
  });

  it('Patch 1: et kort som verken brukeren HAR eller er kjøpets eget opprinnelige kort avvises fortsatt', async () => {
    findUniqueKjopMock.mockResolvedValueOnce({ id: 'kjop-1', brukerId: 'bruker-1', kortId: 'kort-amex-elite' });

    const resultat = await redigerKjop('kjop-1', {
      belop: '500',
      butikkNavn: 'KIWI',
      kortId: 'kort-helt-ukjent',
      dato: '2026-12-02',
      trippelTrumf: false,
    });

    expect(resultat).toEqual({ ok: false, feil: { kort: 'Ugyldig kort.' } });
    expect(findUniqueKortMock).not.toHaveBeenCalled();
    expect(transactionMock).not.toHaveBeenCalled();
  });

  it('eierskaps-sjekk: avviser redigering av en annen brukers kjøp, ingenting endres', async () => {
    findUniqueKjopMock.mockResolvedValueOnce({ id: 'kjop-fremmed', brukerId: 'bruker-ANNEN' });

    const resultat = await redigerKjop('kjop-fremmed', {
      belop: '500',
      butikkNavn: 'KIWI',
      kortId: 'kort-amex-elite',
      dato: '2026-12-02',
      trippelTrumf: false,
    });

    expect(resultat).toEqual({ ok: false, feil: { generell: 'Fant ikke kjøpet.' } });
    expect(transactionMock).not.toHaveBeenCalled();
    expect(findManyBrukerKortMock).not.toHaveBeenCalled();
  });

  it('eierskaps-sjekk: avviser redigering av et kjøp som ikke finnes', async () => {
    findUniqueKjopMock.mockResolvedValueOnce(null);

    const resultat = await redigerKjop('kjop-ukjent', {
      belop: '500',
      butikkNavn: 'KIWI',
      kortId: 'kort-amex-elite',
      dato: '2026-12-02',
      trippelTrumf: false,
    });

    expect(resultat).toEqual({ ok: false, feil: { generell: 'Fant ikke kjøpet.' } });
    expect(transactionMock).not.toHaveBeenCalled();
  });

  it('ugyldig input (tomt beløp): feltfeil, ingenting lagret (samme mønster som lagreKjop)', async () => {
    findUniqueKjopMock.mockResolvedValueOnce({ id: 'kjop-1', brukerId: 'bruker-1', kortId: 'kort-amex-elite' });

    const resultat = await redigerKjop('kjop-1', {
      belop: '',
      butikkNavn: 'KIWI',
      kortId: 'kort-amex-elite',
      dato: '2026-12-02',
      trippelTrumf: false,
    });

    expect(resultat).toEqual({ ok: false, feil: { belop: 'Oppgi et gyldig beløp (0 eller mer).' } });
    expect(transactionMock).not.toHaveBeenCalled();
  });

  it('ugyldig input (tom butikk): feltfeil, ingenting lagret', async () => {
    findUniqueKjopMock.mockResolvedValueOnce({ id: 'kjop-1', brukerId: 'bruker-1', kortId: 'kort-amex-elite' });

    const resultat = await redigerKjop('kjop-1', {
      belop: '500',
      butikkNavn: '   ',
      kortId: 'kort-amex-elite',
      dato: '2026-12-02',
      trippelTrumf: false,
    });

    expect(resultat).toEqual({ ok: false, feil: { butikk: 'Oppgi butikk.' } });
    expect(transactionMock).not.toHaveBeenCalled();
  });

  it('uventet databasefeil under transaksjonen returneres som { ok: false, feil }, aldri kastet', async () => {
    findUniqueKjopMock.mockResolvedValueOnce({ id: 'kjop-1', brukerId: 'bruker-1', kortId: 'kort-amex-elite' });
    transactionMock.mockRejectedValueOnce(new Error('nettverksfeil'));

    const resultat = await redigerKjop('kjop-1', {
      belop: '500',
      butikkNavn: 'KIWI',
      kortId: 'kort-amex-elite',
      dato: '2026-12-02',
      trippelTrumf: false,
    });

    expect(resultat).toEqual({ ok: false, feil: { generell: 'Noe gikk feil. Prøv igjen.' } });
  });

  it('Patch 4 (TOCTOU): Prisma P2025 under transaksjonen gir "Fant ikke kjøpet.", ikke den generelle feilen', async () => {
    findUniqueKjopMock.mockResolvedValueOnce({ id: 'kjop-1', brukerId: 'bruker-1', kortId: 'kort-amex-elite' });

    const p2025 = new Prisma.PrismaClientKnownRequestError(
      'An operation failed because it depends on one or more records that were required but not found.',
      { code: 'P2025', clientVersion: '7.10.1' },
    );
    transactionMock.mockRejectedValueOnce(p2025);

    const resultat = await redigerKjop('kjop-1', {
      belop: '500',
      butikkNavn: 'KIWI',
      kortId: 'kort-amex-elite',
      dato: '2026-12-02',
      trippelTrumf: false,
    });

    expect(resultat).toEqual({ ok: false, feil: { generell: 'Fant ikke kjøpet.' } });
  });
});

describe('slettKjop (spec-2-6: FR-10, NFR-9/AR-8)', () => {
  beforeEach(() => {
    findUniqueKjopMock.mockReset();
    deleteKjopMock.mockReset();
    krevSesjonMock.mockReset();
    krevSesjonMock.mockResolvedValue({ user: { id: 'bruker-1' } });
  });

  it('sletter kjøpet (Poengtransaksjoner følger med via onDelete: Cascade)', async () => {
    findUniqueKjopMock.mockResolvedValueOnce({ id: 'kjop-1', brukerId: 'bruker-1' });
    deleteKjopMock.mockResolvedValueOnce({ id: 'kjop-1' });

    const resultat = await slettKjop('kjop-1');

    expect(resultat).toEqual({ ok: true });
    expect(findUniqueKjopMock).toHaveBeenCalledWith({ where: { id: 'kjop-1' } });
    // Patch 8 (forsvar-i-dybden): brukerId i selve where-filteret.
    expect(deleteKjopMock).toHaveBeenCalledWith({ where: { id: 'kjop-1', brukerId: 'bruker-1' } });
  });

  it('eierskaps-sjekk: avviser sletting av en annen brukers kjøp, ingenting slettes', async () => {
    findUniqueKjopMock.mockResolvedValueOnce({ id: 'kjop-fremmed', brukerId: 'bruker-ANNEN' });

    const resultat = await slettKjop('kjop-fremmed');

    expect(resultat).toEqual({ ok: false, feil: { generell: 'Fant ikke kjøpet.' } });
    expect(deleteKjopMock).not.toHaveBeenCalled();
  });

  it('eierskaps-sjekk: avviser sletting av et kjøp som ikke finnes', async () => {
    findUniqueKjopMock.mockResolvedValueOnce(null);

    const resultat = await slettKjop('kjop-ukjent');

    expect(resultat).toEqual({ ok: false, feil: { generell: 'Fant ikke kjøpet.' } });
    expect(deleteKjopMock).not.toHaveBeenCalled();
  });

  it('uventet databasefeil returneres som { ok: false, feil }, aldri kastet', async () => {
    findUniqueKjopMock.mockResolvedValueOnce({ id: 'kjop-1', brukerId: 'bruker-1' });
    deleteKjopMock.mockRejectedValueOnce(new Error('nettverksfeil'));

    const resultat = await slettKjop('kjop-1');

    expect(resultat).toEqual({ ok: false, feil: { generell: 'Noe gikk feil. Prøv igjen.' } });
  });

  it('Patch 4 (TOCTOU): Prisma P2025 på selve delete gir "Fant ikke kjøpet.", ikke den generelle feilen', async () => {
    findUniqueKjopMock.mockResolvedValueOnce({ id: 'kjop-1', brukerId: 'bruker-1' });
    const p2025 = new Prisma.PrismaClientKnownRequestError('Record to delete does not exist.', {
      code: 'P2025',
      clientVersion: '7.10.1',
    });
    deleteKjopMock.mockRejectedValueOnce(p2025);

    const resultat = await slettKjop('kjop-1');

    expect(resultat).toEqual({ ok: false, feil: { generell: 'Fant ikke kjøpet.' } });
  });
});
