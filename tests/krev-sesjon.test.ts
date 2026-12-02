import { beforeEach, describe, expect, it, vi } from 'vitest';
import { krevFullfortOppsett, krevSesjon } from '../src/app/krev-sesjon';

// AR-8: krevSesjon() er den eneste beskyttelsen for Hjem/Før kjøp/Kjøp/Meg/
// Oppsett. Mocker auth.api.getSession, db.brukerProfil.findUnique og
// next/navigation.redirect slik at testen kjører uten database/nettverk.
// `vi.hoisted` er nødvendig siden `vi.mock`-kallene under hoistes til toppen
// av fila av Vitest — vanlige `const`/`let` ville blitt referert før de er
// initialisert.
const { getSessionMock, findUniqueMock, redirectMock } = vi.hoisted(() => ({
  getSessionMock: vi.fn(),
  findUniqueMock: vi.fn(),
  redirectMock: vi.fn((url: string) => {
    // Ekte `redirect()` returnerer aldri — kaster, slik at koden etter den
    // ikke kjører. Mocken må gjøre det samme for at kontrollflyten i
    // krev-sesjon.ts skal testes riktig.
    throw new Error(`REDIRECT:${url}`);
  }),
}));

vi.mock('../src/app/auth', () => ({
  auth: {
    api: {
      getSession: getSessionMock,
    },
  },
}));

vi.mock('../src/app/db', () => ({
  db: { brukerProfil: { findUnique: findUniqueMock } },
}));

vi.mock('next/navigation', () => ({
  redirect: redirectMock,
}));

vi.mock('next/headers', () => ({
  headers: vi.fn(async () => new Headers()),
}));

describe('krevSesjon (AR-8)', () => {
  beforeEach(() => {
    getSessionMock.mockReset();
    findUniqueMock.mockReset();
    redirectMock.mockClear();
  });

  it('omdirigerer til /logg-inn når det ikke finnes en sesjon', async () => {
    getSessionMock.mockResolvedValueOnce(null);

    await expect(krevSesjon()).rejects.toThrow('REDIRECT:/logg-inn');
    expect(redirectMock).toHaveBeenCalledWith('/logg-inn');
  });

  it('returnerer sesjonen uten å omdirigere når den finnes', async () => {
    const sesjon = { user: { id: '1' }, session: { id: 'abc' } };
    getSessionMock.mockResolvedValueOnce(sesjon);

    await expect(krevSesjon()).resolves.toEqual(sesjon);
    expect(redirectMock).not.toHaveBeenCalled();
  });

  it('omdirigerer til /logg-inn (feiler lukket) når getSession kaster en feil', async () => {
    getSessionMock.mockRejectedValueOnce(new Error('nettverksfeil'));

    await expect(krevSesjon()).rejects.toThrow('REDIRECT:/logg-inn');
    expect(redirectMock).toHaveBeenCalledWith('/logg-inn');
  });
});

// Story 2.4 (AR-8): krevFullfortOppsett() er den samme
// BrukerProfil/poengmal-sjekken som (app)/layout.tsx brukte inline før
// Story 2.4 — flyttet hit for gjenbruk fra /registrer-kjop. Denne
// dekningen erstatter det tidligere tests/app-layout.test.ts hadde
// (se den filen for AppLayouts tynnere delegerings-test).
describe('krevFullfortOppsett (AR-8)', () => {
  beforeEach(() => {
    getSessionMock.mockReset();
    findUniqueMock.mockReset();
    redirectMock.mockClear();
    getSessionMock.mockResolvedValue({ user: { id: 'bruker-1' }, session: { id: 'abc' } });
  });

  it('omdirigerer til /logg-inn når det ikke finnes en sesjon', async () => {
    getSessionMock.mockReset();
    getSessionMock.mockResolvedValueOnce(null);

    await expect(krevFullfortOppsett()).rejects.toThrow('REDIRECT:/logg-inn');
    expect(redirectMock).toHaveBeenCalledWith('/logg-inn');
    expect(findUniqueMock).not.toHaveBeenCalled();
  });

  it('omdirigerer til /oppsett når ingen BrukerProfil-rad finnes', async () => {
    findUniqueMock.mockResolvedValueOnce(null);

    await expect(krevFullfortOppsett()).rejects.toThrow('REDIRECT:/oppsett');
    expect(redirectMock).toHaveBeenCalledWith('/oppsett');
  });

  it('omdirigerer til /oppsett/mal når raden finnes men poengmal er null', async () => {
    findUniqueMock.mockResolvedValueOnce({ poengmal: null });

    await expect(krevFullfortOppsett()).rejects.toThrow('REDIRECT:/oppsett/mal');
    expect(redirectMock).toHaveBeenCalledWith('/oppsett/mal');
  });

  it('returnerer sesjonen uten å omdirigere når poengmal er satt', async () => {
    findUniqueMock.mockResolvedValueOnce({ poengmal: 180000 });

    const resultat = await krevFullfortOppsett();

    expect(redirectMock).not.toHaveBeenCalled();
    expect(resultat).toEqual({ user: { id: 'bruker-1' }, session: { id: 'abc' } });
  });

  it('omdirigerer til /oppsett (feiler lukket) når databasekallet kaster en feil', async () => {
    findUniqueMock.mockRejectedValueOnce(new Error('nettverksfeil'));

    await expect(krevFullfortOppsett()).rejects.toThrow('REDIRECT:/oppsett');
    expect(redirectMock).toHaveBeenCalledWith('/oppsett');
  });
});
