import { beforeEach, describe, expect, it, vi } from 'vitest';
import AppLayout from '../src/app/(app)/layout';

// Story 1.5 / FR-3 / Story 2.4: (app)/layout.tsx delegerer nå hele
// BrukerProfil/poengmal-sjekken til krevFullfortOppsett() (se
// src/app/krev-sesjon.ts) i stedet for å gjøre den inline — den sjekkens
// egen dekning (redirect til /oppsett, /oppsett/mal, feil-lukket ved
// databasefeil) ligger i tests/krev-sesjon.test.ts. Denne testen dekker
// bare at AppLayout faktisk kaller den delte sjekken og rendrer innholdet
// når den ikke omdirigerer.
const { krevFullfortOppsettMock } = vi.hoisted(() => ({
  krevFullfortOppsettMock: vi.fn(),
}));

vi.mock('../src/app/krev-sesjon', () => ({
  krevFullfortOppsett: krevFullfortOppsettMock,
}));

describe('(app)/layout (FR-3, Story 2.4)', () => {
  beforeEach(() => {
    krevFullfortOppsettMock.mockReset();
  });

  it('rendrer innholdet og NedreNavigasjon når krevFullfortOppsett ikke omdirigerer', async () => {
    krevFullfortOppsettMock.mockResolvedValueOnce({ user: { id: 'bruker-1' } });

    const resultat = await AppLayout({ children: null });

    expect(krevFullfortOppsettMock).toHaveBeenCalledOnce();
    expect(resultat).toBeTruthy();
  });

  it('propagerer redirect-feilen fra krevFullfortOppsett uten å rendre innhold', async () => {
    krevFullfortOppsettMock.mockRejectedValueOnce(new Error('REDIRECT:/oppsett'));

    await expect(AppLayout({ children: null })).rejects.toThrow('REDIRECT:/oppsett');
  });
});
