import { beforeEach, describe, expect, it, vi } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import MegSide from '../src/app/(app)/meg/page';

// Spec-1-7: samme mocking-mønster som tests/app-layout.test.ts (mocker
// krevSesjon og db slik at testen kjører uten database/nettverk). MegSide()
// er en Server Component (async function som returnerer et React-element
// direkte, ikke JSX), så den kalles direkte og resultatet rendres med
// renderToStaticMarkup for å kunne lese av tekstinnholdet (ikke bare
// sant/usant på selve elementet).
const { findUniqueMock, findManyMock, kjopAggregateMock, poengtransaksjonAggregateMock, krevSesjonMock, hentAktivSatsMock } =
  vi.hoisted(() => ({
    findUniqueMock: vi.fn(),
    findManyMock: vi.fn(),
    kjopAggregateMock: vi.fn(),
    poengtransaksjonAggregateMock: vi.fn(),
    krevSesjonMock: vi.fn(),
    hentAktivSatsMock: vi.fn(),
  }));

vi.mock('../src/app/db', () => ({
  db: {
    brukerProfil: { findUnique: findUniqueMock },
    brukerKort: { findMany: findManyMock },
    kjop: { aggregate: kjopAggregateMock },
    poengtransaksjon: { aggregate: poengtransaksjonAggregateMock },
  },
}));

vi.mock('../src/app/krev-sesjon', () => ({
  krevSesjon: krevSesjonMock,
}));

// Annelis forslag 2026-12-06: page.tsx slår nå opp de to Trumf-satsene via
// den delte hentAktivSats() (registrer-kjop/sats.ts) for å regne ut det
// samme "ventende"-tallet Hjems fremdriftsbar viser -- samme mocking-mønster
// som tests/hjem-page.test.ts.
vi.mock('../src/app/registrer-kjop/sats', () => ({
  hentAktivSats: hentAktivSatsMock,
}));

const TRUMF_TIL_EUROBONUS_SATS = { verdi: { toNumber: () => 13.5 } };
const TRUMF_OVERFORINGSGRENSE_SATS = { verdi: { toNumber: () => 20000 } };

// LoggUtKnapp importerer authClient via '@/app/auth-client' (better-auth) —
// aliaset '@/*' løses ikke av vitest.config.ts (ingen tsconfig-paths-
// plugin), og better-auth/react har egne nettverksforutsetninger som ikke
// hører hjemme i denne rene page.tsx-testen. Samme begrunnelse som
// SaldoForm/LoggUtKnapp bruker useRouter() fra next/navigation, som kaster
// uten en ekte App Router-kontekst — mockes derfor begge steder.
vi.mock('../src/app/(app)/meg/logg-ut-knapp', () => ({
  default: () => null,
}));

// Spec-1-8: samme begrunnelse som logg-ut-knapp.tsx over — importerer også
// authClient via '@/app/auth-client', som '@/*'-aliaset ikke løser i
// vitest.config.ts.
vi.mock('../src/app/(app)/meg/bytt-passord-form', () => ({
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
  companionTicketUtlopsdato: null,
  updatedAt: new Date('2026-11-28T12:00:00Z'),
};

describe('MegSide (spec-1-7/1-8)', () => {
  beforeEach(() => {
    findUniqueMock.mockReset();
    findManyMock.mockReset();
    kjopAggregateMock.mockReset();
    poengtransaksjonAggregateMock.mockReset();
    krevSesjonMock.mockReset();
    hentAktivSatsMock.mockReset();
    krevSesjonMock.mockResolvedValue({ user: { id: 'bruker-1', email: 'bruker1@eksempel.test' } });
    kjopAggregateMock.mockResolvedValue({ _sum: { belopOre: 0 } });
    poengtransaksjonAggregateMock.mockResolvedValue({ _sum: { trumfKronerOre: 0 } });
    hentAktivSatsMock.mockImplementation((_kilde: string, poengtype: string) =>
      Promise.resolve(
        poengtype === 'TRUMF_TIL_EUROBONUS' ? TRUMF_TIL_EUROBONUS_SATS : TRUMF_OVERFORINGSGRENSE_SATS,
      ),
    );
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

  // Spec-1-8: regresjonsvern for Konto-seksjonens e-post-linje — uten
  // denne ville et bytte av feil felt (eller en fjernet linje) ikke blitt
  // fanget, siden ingen tidligere test rørte Konto-delen.
  it('viser innlogget brukers e-post i Konto-seksjonen', async () => {
    findUniqueMock.mockResolvedValueOnce(BRUKER_PROFIL_BASE);
    findManyMock.mockResolvedValueOnce([]);

    const html = renderToStaticMarkup(await MegSide());

    expect(html).toContain('E-post: bruker1@eksempel.test');
  });

  // FR-19 (Annelis forslag 2026-12-06): Companion Ticket-utløpsdato-
  // seksjonen (CompanionTicketForm) skal bare vises når visCompanionTicket
  // er sann (samme re-sjekk som Companion Ticket: Ja-linjen over) OG
  // billetten faktisk er opptjent (150 000 kr brukt på Amex).
  it('viser Companion Ticket-utløpsdato-seksjonen med forhåndsutfylt dato når flagget, kortet og grensen er nådd', async () => {
    findUniqueMock.mockResolvedValueOnce({
      ...BRUKER_PROFIL_BASE,
      amexForbrukOre: 150_000_00,
      companionTicketUtlopsdato: new Date('2027-03-15T00:00:00.000Z'),
    });
    findManyMock.mockResolvedValueOnce([{ kort: { kode: 'amex-elite', navn: 'Amex Elite' } }]);

    const html = renderToStaticMarkup(await MegSide());

    expect(html).toContain('Companion Ticket utløpsdato');
    expect(html).toContain('value="2027-03-15"');
  });

  it('skjuler Companion Ticket-utløpsdato-seksjonen når Amex Elite-kortet ikke finnes', async () => {
    findUniqueMock.mockResolvedValueOnce({ ...BRUKER_PROFIL_BASE, amexForbrukOre: 150_000_00 });
    findManyMock.mockResolvedValueOnce([]);

    const html = renderToStaticMarkup(await MegSide());

    expect(html).not.toContain('Companion Ticket utløpsdato');
  });

  // Annelis forslag 2026-12-06: under 150 000 kr er ingen billett opptjent
  // ennå -- da skal det ikke være mulig å legge til en utløpsdato, selv om
  // Companion Ticket er et valgt mål og Amex Elite-kortet finnes.
  it('skjuler Companion Ticket-utløpsdato-seksjonen når forbruket er under 150 000 kr', async () => {
    findUniqueMock.mockResolvedValueOnce({ ...BRUKER_PROFIL_BASE, amexForbrukOre: 100_000_00 });
    findManyMock.mockResolvedValueOnce([{ kort: { kode: 'amex-elite', navn: 'Amex Elite' } }]);
    kjopAggregateMock.mockResolvedValueOnce({ _sum: { belopOre: 40_000_00 } }); // 140 000 kr totalt

    const html = renderToStaticMarkup(await MegSide());

    expect(html).not.toContain('Companion Ticket utløpsdato');
  });

  // Annelis forslag 2026-12-06: informasjonen som fylles inn skal deles inn
  // per kort -- Amex-forbruket (flyttet ut av SaldoForm) vises alltid
  // sammen med Companion Ticket-utløpsdatoen under en egen "American
  // Express"-seksjon, uavhengig av om Companion Ticket er valgt som mål.
  it('viser "American Express"-seksjonen med Amex-forbruk-feltet alltid, uavhengig av Companion Ticket-valg', async () => {
    findUniqueMock.mockResolvedValueOnce({
      ...BRUKER_PROFIL_BASE,
      harCompanionTicket: false,
      amexForbrukOre: 50_000_00,
    });
    findManyMock.mockResolvedValueOnce([]);

    const html = renderToStaticMarkup(await MegSide());

    expect(html).toContain('American Express (Amex Elite)');
    expect(html).toContain('Amex-forbruk hittil i kalenderåret');
    expect(html).toContain('value="50000"');
  });

  // Annelis forslag 2026-12-06: Mastercard-poengene (Fly Premium) har sin
  // EGEN seksjon med egen Lagre-knapp (MastercardPoengForm) -- en delt
  // knapp med Trumf-kroner/Bonuspoeng i dag i SaldoForm gjorde det uklart
  // om feltet faktisk ble lagret. Samme betingelse (harFlyPremium) som
  // tidligere.
  it('viser "Mastercard Premium"-seksjonen med egen Lagre-knapp når Fly Premium er valgt', async () => {
    findUniqueMock.mockResolvedValueOnce(BRUKER_PROFIL_BASE);
    findManyMock.mockResolvedValueOnce([]);

    const html = renderToStaticMarkup(await MegSide());

    expect(html).toContain('<h2>Mastercard Premium</h2>');
    expect(html).toContain('Poeng opptjent siste 12 måneder');
    expect(html).toContain('value="2000"');
  });

  it('viser ikke "Mastercard Premium"-seksjonen når Fly Premium ikke er valgt', async () => {
    findUniqueMock.mockResolvedValueOnce({ ...BRUKER_PROFIL_BASE, harFlyPremium: false });
    findManyMock.mockResolvedValueOnce([]);

    const html = renderToStaticMarkup(await MegSide());

    expect(html).not.toContain('Mastercard Premium');
  });

  // Annelis forslag 2026-12-06: Trumf-kroner har nå, i likhet med Amex-
  // forbruk/Mastercard-poeng, sin EGEN seksjon med egen Lagre-knapp
  // (TrumfKronerForm) -- en delt knapp med Bonuspoeng i dag i SaldoForm
  // gjorde det uklart om feltet faktisk ble lagret.
  it('viser "Trumf"-seksjonen med egen Lagre-knapp og "ventende"-tallet fra fremdriftsbar-beregningen', async () => {
    findUniqueMock.mockResolvedValueOnce(BRUKER_PROFIL_BASE);
    findManyMock.mockResolvedValueOnce([]);
    poengtransaksjonAggregateMock.mockResolvedValueOnce({ _sum: { trumfKronerOre: 0 } });

    const html = renderToStaticMarkup(await MegSide());

    expect(html).toContain('<h2>Trumf</h2>');
    expect(html).toContain('Trumf-kroner siden siste overføring');
  });

  // Regresjonsvern: SaldoForm skal IKKE lenger ha et eget Mastercard-felt,
  // Amex-felt eller Trumf-kroner-felt (alle flyttet til sin egen seksjon) --
  // bare Bonuspoeng i dag er igjen der.
  it('SaldoForms "Oppdater saldoer"-seksjon har ikke lenger egne Mastercard-/Amex-/Trumf-kroner-felt', async () => {
    findUniqueMock.mockResolvedValueOnce(BRUKER_PROFIL_BASE);
    findManyMock.mockResolvedValueOnce([]);

    const html = renderToStaticMarkup(await MegSide());
    const oppdaterSaldoerStart = html.indexOf('Oppdater saldoer');
    const mastercardStart = html.indexOf('Mastercard Premium');
    const oppdaterSaldoerUtdrag = html.slice(oppdaterSaldoerStart, mastercardStart);

    expect(oppdaterSaldoerUtdrag).not.toContain('Poeng opptjent siste 12 måneder');
    expect(oppdaterSaldoerUtdrag).not.toContain('Amex-forbruk');
    expect(oppdaterSaldoerUtdrag).not.toContain('Trumf-kroner siden siste overføring');
    expect(oppdaterSaldoerUtdrag).toContain('Bonuspoeng i dag');
  });
});
