import { beforeEach, describe, expect, it, vi } from 'vitest';
import { lagreTrumfKroner } from '../src/app/(app)/meg/trumf-kroner-handlinger';

// Annelis forslag 2026-12-06: lagreTrumfKroner() uten database — mocker db
// og krevSesjon (samme mønster som tests/mastercard-poeng-handlinger.test.ts/
// tests/amex-forbruk-handlinger.test.ts). Her mockes i tillegg
// poengtransaksjon.aggregate, siden handleren trekker historikksummen fra
// det innsendte beløpet før den lagres (se trumf-kroner-handlinger.ts).
const { aggregateMock, updateBrukerProfilMock, krevSesjonMock } = vi.hoisted(() => ({
  aggregateMock: vi.fn(),
  updateBrukerProfilMock: vi.fn(),
  krevSesjonMock: vi.fn(),
}));

vi.mock('../src/app/db', () => ({
  db: {
    poengtransaksjon: { aggregate: aggregateMock },
    brukerProfil: { update: updateBrukerProfilMock },
  },
}));

vi.mock('../src/app/krev-sesjon', () => ({
  krevSesjon: krevSesjonMock,
}));

describe('lagreTrumfKroner', () => {
  beforeEach(() => {
    aggregateMock.mockReset();
    updateBrukerProfilMock.mockReset();
    krevSesjonMock.mockReset();
    krevSesjonMock.mockResolvedValue({ user: { id: 'bruker-1' } });
  });

  it('trekker historikksummen fra det innsendte beløpet før lagring (ingen historikk ennå)', async () => {
    aggregateMock.mockResolvedValueOnce({ _sum: { trumfKronerOre: null } });
    updateBrukerProfilMock.mockResolvedValueOnce({});

    const resultat = await lagreTrumfKroner('500');

    expect(resultat).toEqual({ ok: true });
    expect(updateBrukerProfilMock).toHaveBeenCalledWith({
      where: { brukerId: 'bruker-1' },
      data: { trumfKronerOre: 50000 },
    });
  });

  it('gir en NEGATIV startverdi når registrerte kjøps Trumf-historikk overstiger det innsendte beløpet', async () => {
    aggregateMock.mockResolvedValueOnce({ _sum: { trumfKronerOre: 80000 } });
    updateBrukerProfilMock.mockResolvedValueOnce({});

    const resultat = await lagreTrumfKroner('500');

    expect(resultat).toEqual({ ok: true });
    expect(updateBrukerProfilMock).toHaveBeenCalledWith({
      where: { brukerId: 'bruker-1' },
      data: { trumfKronerOre: -30000 },
    });
  });

  it('avviser en ugyldig beløpsstreng uten å kalle db', async () => {
    const resultat = await lagreTrumfKroner('-5');

    expect(resultat).toEqual({
      ok: false,
      feil: { trumfKronerOre: 'Oppgi et gyldig beløp (0 eller mer).' },
    });
    expect(aggregateMock).not.toHaveBeenCalled();
    expect(updateBrukerProfilMock).not.toHaveBeenCalled();
  });

  it('returnerer en generell feil hvis databaseoppdateringen kaster', async () => {
    aggregateMock.mockResolvedValueOnce({ _sum: { trumfKronerOre: 0 } });
    updateBrukerProfilMock.mockRejectedValueOnce(new Error('db nede'));

    const resultat = await lagreTrumfKroner('1000');

    expect(resultat).toEqual({ ok: false, feil: { generell: 'Noe gikk feil. Prøv igjen.' } });
  });
});
