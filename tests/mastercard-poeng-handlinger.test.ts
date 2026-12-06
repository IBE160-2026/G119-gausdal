import { beforeEach, describe, expect, it, vi } from 'vitest';
import { lagreMastercardPoeng } from '../src/app/(app)/meg/mastercard-poeng-handlinger';

// Annelis forslag 2026-12-06: lagreMastercardPoeng() uten database — mocker
// db og krevSesjon (samme mønster som
// tests/amex-forbruk-handlinger.test.ts/tests/companion-ticket-handlinger.test.ts).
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

describe('lagreMastercardPoeng', () => {
  beforeEach(() => {
    updateBrukerProfilMock.mockReset();
    krevSesjonMock.mockReset();
    krevSesjonMock.mockResolvedValue({ user: { id: 'bruker-1' } });
  });

  it('lagrer et gyldig poengtall for innlogget bruker', async () => {
    updateBrukerProfilMock.mockResolvedValueOnce({});

    const resultat = await lagreMastercardPoeng('80000');

    expect(resultat).toEqual({ ok: true });
    expect(updateBrukerProfilMock).toHaveBeenCalledWith({
      where: { brukerId: 'bruker-1' },
      data: { bonuspoengSiste12Mnd: 80000 },
    });
  });

  it('avviser en ugyldig poengstreng uten å kalle db', async () => {
    const resultat = await lagreMastercardPoeng('-5');

    expect(resultat).toEqual({
      ok: false,
      feil: { bonuspoengSiste12Mnd: 'Oppgi et gyldig antall poeng (0 eller mer).' },
    });
    expect(updateBrukerProfilMock).not.toHaveBeenCalled();
  });

  it('returnerer en generell feil hvis databaseoppdateringen kaster', async () => {
    updateBrukerProfilMock.mockRejectedValueOnce(new Error('db nede'));

    const resultat = await lagreMastercardPoeng('1000');

    expect(resultat).toEqual({ ok: false, feil: { generell: 'Noe gikk feil. Prøv igjen.' } });
  });
});
