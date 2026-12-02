import { beforeEach, describe, expect, it, vi } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import MegSide from '../src/app/(app)/meg/page';

// Spec-1-7: samme mocking-mønster som tests/app-layout.test.ts (mocker
// krevSesjon og db slik at testen kjører uten database/nettverk). MegSide()
// er en Server Component (async function som returnerer et React-element
// direkte, ikke JSX), så den kalles direkte og resultatet rendres med
// renderToStaticMarkup for å kunne lese av tekstinnholdet (ikke bare
// sant/usant på selve elementet).
const { findUniqueMock, findManyMock, krevSesjonMock } = vi.hoisted(() => ({
  findUniqueMock: vi.fn(),
  findManyMock: vi.fn(),
  krevSesjonMock: vi.fn(),
}));

vi.mock('../src/app/db', () => ({
  db: {
    brukerProfil: { findUnique: findUniqueMock },
    brukerKort: { findMany: findManyMock },
  },
}));

vi.mock('../src/app/krev-sesjon', () => ({
  krevSesjon: krevSesjonMock,
}));

// LoggUtKnapp importerer authClient via '@/app/auth-client' (better-auth) —
// aliaset '@/*' løses ikke av vitest.config.ts (ingen tsconfig-paths-
// plugin), og better-auth/react har egne nettverksforutsetninger som ikke
// hører hjemme i denne rene page.tsx-testen. Samme begrunnelse som
// SaldoForm/LoggUtKnapp bruker useRouter() fra next/navigation, som kaster
// uten en ekte App Router-kontekst — mockes derfor begge steder.
vi.mock('../src/app/(app)/meg/logg-ut-knapp', () => ({
  default: () => null,
}));

vi.mock('next/navigation', () => ({
  useRouter: () => ({ push: vi.fn(), refresh: vi.fn() }),
}));

const BRUKER_PROFIL_BASE = {
  poengmal: 180000,
  trumfKoblet: true,
  kunSas: false,
  harCompanionTicket: true,
  harFlyPremium: true,
  bonuspoengIDag: 1000,
  bonuspoengSiste12Mnd: 2000,
  amexForbrukOre: 300000,
  trumfKronerOre: 50000,
  updatedAt: new Date('2026-11-28T12:00:00Z'),
};

describe('MegSide (spec-1-7)', () => {
  beforeEach(() => {
    findUniqueMock.mockReset();
    findManyMock.mockReset();
    krevSesjonMock.mockReset();
    krevSesjonMock.mockResolvedValue({ user: { id: 'bruker-1' } });
  });

  it('viser IKKE Companion Ticket/Fly Premium når flagget er satt men kortet ikke lenger finnes', async () => {
    findUniqueMock.mockResolvedValueOnce(BRUKER_PROFIL_BASE);
    // Boundaries: harCompanionTicket/harFlyPremium er satt på profilen, men
    // brukeren har ingen BrukerKort-rader igjen (f.eks. fjernet via
    // /oppsett i en annen fane) — re-sjekken skal da skjule begge linjene.
    findManyMock.mockResolvedValueOnce([]);

    const html = renderToStaticMarkup(await MegSide());

    expect(html).not.toContain('Companion Ticket: Ja');
    expect(html).not.toContain('Fly Premium: Ja');
  });

  it('viser Companion Ticket/Fly Premium når flagget er satt og de matchende kortene finnes', async () => {
    findUniqueMock.mockResolvedValueOnce(BRUKER_PROFIL_BASE);
    findManyMock.mockResolvedValueOnce([
      { kort: { kode: 'amex-elite', navn: 'Amex Elite' } },
      { kort: { kode: 'mastercard-premium', navn: 'Mastercard Premium' } },
    ]);

    const html = renderToStaticMarkup(await MegSide());

    expect(html).toContain('Companion Ticket: Ja');
    expect(html).toContain('Fly Premium: Ja');
  });
});
