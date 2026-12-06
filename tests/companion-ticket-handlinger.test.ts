import { beforeEach, describe, expect, it, vi } from 'vitest';
import { lagreCompanionTicketUtlopsdato } from '../src/app/(app)/meg/companion-ticket-handlinger';

// FR-19 (Annelis forslag 2026-12-06): lagreCompanionTicketUtlopsdato() uten
// database — mocker db og krevSesjon (samme mønster som
// tests/registrer-kjop-handlinger.test.ts/tests/kjop-id-handlinger.test.ts).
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

describe('lagreCompanionTicketUtlopsdato (FR-19)', () => {
  beforeEach(() => {
    updateBrukerProfilMock.mockReset();
    krevSesjonMock.mockReset();
    krevSesjonMock.mockResolvedValue({ user: { id: 'bruker-1' } });
  });

  it('lagrer en gyldig dato som UTC-midnatt for innlogget bruker', async () => {
    updateBrukerProfilMock.mockResolvedValueOnce({});

    const resultat = await lagreCompanionTicketUtlopsdato('2027-03-15');

    expect(resultat).toEqual({ ok: true });
    expect(updateBrukerProfilMock).toHaveBeenCalledWith({
      where: { brukerId: 'bruker-1' },
      data: { companionTicketUtlopsdato: new Date('2027-03-15T00:00:00.000Z') },
    });
  });

  it('tom streng fjerner datoen (setter null)', async () => {
    updateBrukerProfilMock.mockResolvedValueOnce({});

    const resultat = await lagreCompanionTicketUtlopsdato('');

    expect(resultat).toEqual({ ok: true });
    expect(updateBrukerProfilMock).toHaveBeenCalledWith({
      where: { brukerId: 'bruker-1' },
      data: { companionTicketUtlopsdato: null },
    });
  });

  it('avviser en ugyldig datostreng uten å kalle db', async () => {
    const resultat = await lagreCompanionTicketUtlopsdato('15. mars 2027');

    expect(resultat).toEqual({ ok: false, feil: { utlopsdato: 'Oppgi en gyldig dato.' } });
    expect(updateBrukerProfilMock).not.toHaveBeenCalled();
  });

  it('returnerer en generell feil hvis databaseoppdateringen kaster', async () => {
    updateBrukerProfilMock.mockRejectedValueOnce(new Error('db nede'));

    const resultat = await lagreCompanionTicketUtlopsdato('2027-03-15');

    expect(resultat).toEqual({ ok: false, feil: { generell: 'Noe gikk feil. Prøv igjen.' } });
  });
});
