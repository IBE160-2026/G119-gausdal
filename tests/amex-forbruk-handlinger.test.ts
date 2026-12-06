import { beforeEach, describe, expect, it, vi } from 'vitest';
import { lagreAmexForbruk } from '../src/app/(app)/meg/amex-forbruk-handlinger';

// Annelis forslag 2026-12-06: lagreAmexForbruk() uten database — mocker db
// og krevSesjon (samme mønster som tests/companion-ticket-handlinger.test.ts).
const { updateBrukerProfilMock, krevSesjonMock } = vi.hoisted(() => ({
  updateBrukerProfilMock: vi.fn(),
  krevSesjonMock: vi.fn(),
}));

vi.mock('../src/app/db', () => ({
  db: {
    brukerProfil: { update: updateBrukerProfilMock },
  },
}));

vi.mock('../src/app/krev-sesjon', () => ({
  krevSesjon: krevSesjonMock,
}));

describe('lagreAmexForbruk', () => {
  beforeEach(() => {
    updateBrukerProfilMock.mockReset();
    krevSesjonMock.mockReset();
    krevSesjonMock.mockResolvedValue({ user: { id: 'bruker-1' } });
  });

  it('lagrer et gyldig kronebeløp som øre for innlogget bruker', async () => {
    updateBrukerProfilMock.mockResolvedValueOnce({});

    const resultat = await lagreAmexForbruk('1504,32');

    expect(resultat).toEqual({ ok: true });
    expect(updateBrukerProfilMock).toHaveBeenCalledWith({
      where: { brukerId: 'bruker-1' },
      data: { amexForbrukOre: 150432 },
    });
  });

  it('avviser en ugyldig beløpsstreng uten å kalle db', async () => {
    const resultat = await lagreAmexForbruk('-100');

    expect(resultat).toEqual({ ok: false, feil: { amexForbrukOre: 'Oppgi et gyldig beløp (0 eller mer).' } });
    expect(updateBrukerProfilMock).not.toHaveBeenCalled();
  });

  it('returnerer en generell feil hvis databaseoppdateringen kaster', async () => {
    updateBrukerProfilMock.mockRejectedValueOnce(new Error('db nede'));

    const resultat = await lagreAmexForbruk('1000');

    expect(resultat).toEqual({ ok: false, feil: { generell: 'Noe gikk feil. Prøv igjen.' } });
  });
});
