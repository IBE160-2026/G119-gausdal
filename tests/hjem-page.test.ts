import { beforeEach, describe, expect, it, vi } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import HjemSide from '../src/app/(app)/page';

// Story 2.4 (AR-6): samme mocking-mønster som tests/meg-page.test.ts (mocker
// krevSesjon og db slik at testen kjører uten database/nettverk). HjemSide()
// er en Server Component (async function som returnerer et React-element
// direkte, ikke JSX), så den kalles direkte og resultatet rendres med
// renderToStaticMarkup for å kunne lese av tekstinnholdet.
const {
  findUniqueBrukerProfilMock,
  findManyBrukerKortMock,
  aggregateMock,
  krevSesjonMock,
  hentAktivSatsMock,
} = vi.hoisted(() => ({
  findUniqueBrukerProfilMock: vi.fn(),
  findManyBrukerKortMock: vi.fn(),
  aggregateMock: vi.fn(),
  krevSesjonMock: vi.fn(),
  hentAktivSatsMock: vi.fn(),
}));

vi.mock('../src/app/db', () => ({
  db: {
    brukerProfil: { findUnique: findUniqueBrukerProfilMock },
    brukerKort: { findMany: findManyBrukerKortMock },
    poengtransaksjon: { aggregate: aggregateMock },
  },
}));

vi.mock('../src/app/krev-sesjon', () => ({
  krevSesjon: krevSesjonMock,
}));

// Story 3.2 (FR-17): (app)/page.tsx slår opp de to Trumf-satsene via den
// delte hentAktivSats() (registrer-kjop/sats.ts) — mocket her i stedet for
// db.sats direkte, siden det er den faktiske importerte funksjonen siden
// bruker.
vi.mock('../src/app/registrer-kjop/sats', () => ({
  hentAktivSats: hentAktivSatsMock,
}));

// Standard: begge Trumf-satsene finnes og Trumf-aggregatet er tomt (0 Trumf-
// kroner fra kjøp) — testene under overstyrer med .mockResolvedValueOnce der
// det trengs. Rekkefølgen på kallene i (app)/page.tsx er
// aggregate(KORT), aggregate(TRUMF), hentAktivSats(TIL_EUROBONUS),
// hentAktivSats(OVERFORINGSGRENSE).
const TRUMF_TIL_EUROBONUS_SATS = { verdi: { toNumber: () => 13.5 } };
const TRUMF_OVERFORINGSGRENSE_SATS = { verdi: { toNumber: () => 20000 } };

const BRUKER_PROFIL_BASE = {
  poengmal: 180000,
  trumfKoblet: true,
  kunSas: false,
  harCompanionTicket: false,
  harFlyPremium: false,
  bonuspoengIDag: 1000,
  bonuspoengSiste12Mnd: 0,
  amexForbrukOre: 0,
  trumfKronerOre: 0,
};

describe('HjemSide (Story 2.4, AR-6)', () => {
  beforeEach(() => {
    findUniqueBrukerProfilMock.mockReset();
    findManyBrukerKortMock.mockReset();
    aggregateMock.mockReset();
    krevSesjonMock.mockReset();
    hentAktivSatsMock.mockReset();
    krevSesjonMock.mockResolvedValue({ user: { id: 'bruker-1' } });
    hentAktivSatsMock.mockImplementation((_kilde: string, poengtype: string) =>
      Promise.resolve(
        poengtype === 'TRUMF_TIL_EUROBONUS' ? TRUMF_TIL_EUROBONUS_SATS : TRUMF_OVERFORINGSGRENSE_SATS,
      ),
    );
  });

  it('"poeng nå" = bonuspoengIDag + SUM av KORT-Poengtransaksjon.poeng (ingen Trumf opptjent)', async () => {
    findUniqueBrukerProfilMock.mockResolvedValueOnce(BRUKER_PROFIL_BASE);
    findManyBrukerKortMock.mockResolvedValueOnce([]);
    aggregateMock
      .mockResolvedValueOnce({ _sum: { poeng: 250 } })
      .mockResolvedValueOnce({ _sum: { trumfKronerOre: null } });

    const html = renderToStaticMarkup(await HjemSide());

    // 1000 (bonuspoengIDag) + 250 (KORT-sum) + 0 (ingen Trumf) = 1250.
    expect(html).toContain('1 250');
  });

  it('det første aggregatet filtrerer på kilde: "KORT", det andre på "TRUMF"', async () => {
    findUniqueBrukerProfilMock.mockResolvedValueOnce(BRUKER_PROFIL_BASE);
    findManyBrukerKortMock.mockResolvedValueOnce([]);
    aggregateMock
      .mockResolvedValueOnce({ _sum: { poeng: 250 } })
      .mockResolvedValueOnce({ _sum: { trumfKronerOre: null } });

    await HjemSide();

    expect(aggregateMock).toHaveBeenNthCalledWith(
      1,
      expect.objectContaining({ where: expect.objectContaining({ kilde: 'KORT' }) }),
    );
    expect(aggregateMock).toHaveBeenNthCalledWith(
      2,
      expect.objectContaining({ where: expect.objectContaining({ kilde: 'TRUMF' }) }),
    );
  });

  it('tåler at begge aggregatenes sum er null: "poeng nå" = bonuspoengIDag', async () => {
    findUniqueBrukerProfilMock.mockResolvedValueOnce(BRUKER_PROFIL_BASE);
    findManyBrukerKortMock.mockResolvedValueOnce([]);
    aggregateMock
      .mockResolvedValueOnce({ _sum: { poeng: null } })
      .mockResolvedValueOnce({ _sum: { trumfKronerOre: null } });

    const html = renderToStaticMarkup(await HjemSide());

    expect(html).toContain('1 000');
  });

  // Story 3.2 (FR-17): 200 Trumf-kroner (20 000 øre) opptjent, koblet ->
  // nøyaktig én hel overføringsgrense -> 2700 poeng OVERFØRT, lagt til
  // «poeng nå» (ikke bare vist i fordelingen som før Epic 3).
  it('«poeng nå» inkluderer OVERFØRTE Trumf-poeng (200 Trumf-kroner, koblet -> 2700 poeng overført)', async () => {
    findUniqueBrukerProfilMock.mockResolvedValueOnce({
      ...BRUKER_PROFIL_BASE,
      bonuspoengIDag: 0,
      trumfKronerOre: 0,
    });
    findManyBrukerKortMock.mockResolvedValueOnce([]);
    aggregateMock
      .mockResolvedValueOnce({ _sum: { poeng: 0 } })
      .mockResolvedValueOnce({ _sum: { trumfKronerOre: 20000 } });

    const html = renderToStaticMarkup(await HjemSide());

    expect(html).toContain('2 700');
  });

  it('Trumf ikke koblet (FR-5): opptjente Trumf-kroner teller IKKE med i «poeng nå»', async () => {
    findUniqueBrukerProfilMock.mockResolvedValueOnce({
      ...BRUKER_PROFIL_BASE,
      bonuspoengIDag: 500,
      trumfKoblet: false,
      trumfKronerOre: 0,
    });
    findManyBrukerKortMock.mockResolvedValueOnce([]);
    aggregateMock
      .mockResolvedValueOnce({ _sum: { poeng: 0 } })
      .mockResolvedValueOnce({ _sum: { trumfKronerOre: 20000 } });

    const html = renderToStaticMarkup(await HjemSide());

    // 500 (bonuspoengIDag) + 0 (KORT) + 0 (Trumf ikke koblet, selv om 20 000
    // øre er opptjent) = 500, ikke 500 + 2700.
    expect(html).toContain('500');
    expect(html).not.toContain('2 700');
  });

  it('startverdien (brukerProfil.trumfKronerOre) legges til lagrede kjøps Trumf-kroner — nøyaktig én grense, ingen ventende', async () => {
    findUniqueBrukerProfilMock.mockResolvedValueOnce({
      ...BRUKER_PROFIL_BASE,
      bonuspoengIDag: 0,
      trumfKronerOre: 15000, // startverdi
    });
    findManyBrukerKortMock.mockResolvedValueOnce([]);
    aggregateMock
      .mockResolvedValueOnce({ _sum: { poeng: 0 } })
      .mockResolvedValueOnce({ _sum: { trumfKronerOre: 5000 } }); // 15000 + 5000 = 20000 øre = nøyaktig én grense

    const html = renderToStaticMarkup(await HjemSide());

    expect(html).toContain('2 700');
    // Nøyaktig én hel grense -> ingen rest -> ingen "venter"-klausul (ellers
    // ville en fremtidig av-og-til-feil i overført/ventende-skillet ikke
    // blitt fanget her).
    expect(html).not.toContain('venter på overføring');
  });

  // Story 3.2 (FR-17/UX-DR4): resten UNDER neste hele grense skal vises som
  // VENTENDE, med samme skjermleser-formulering som AC-eksempelet
  // ("X av Y poeng, Z venter på overføring") — dekker selve kjernen i denne
  // historien, ikke bare grensetilfellet der ventende alltid er 0.
  it('Trumf-kroner over én hel grense gir et ventende-segment med riktig skjermleser-tekst', async () => {
    findUniqueBrukerProfilMock.mockResolvedValueOnce({
      ...BRUKER_PROFIL_BASE,
      bonuspoengIDag: 0,
      trumfKronerOre: 0,
    });
    findManyBrukerKortMock.mockResolvedValueOnce([]);
    aggregateMock
      .mockResolvedValueOnce({ _sum: { poeng: 0 } })
      .mockResolvedValueOnce({ _sum: { trumfKronerOre: 25000 } }); // 1 hel grense (20000) + 5000 ventende

    const html = renderToStaticMarkup(await HjemSide());

    // Overført: floor(20000*13.5/100)=2700. Ventende: floor(5000*13.5/100)=675.
    // ventendeKronerOre=5000 øre -> "50 Trumf-kroner" (Annelis forslag 2026-12-05).
    expect(html).toContain('2 700');
    expect(html).toContain(
      'aria-label="2 700 av 180 000 poeng, 675 poeng (50 Trumf-kroner) venter på overføring"',
    );
  });

  it('fail gracefully (skal ikke skje): akkurat ÉN manglende Trumf-sats gir 0 overført i stedet for å krasje', async () => {
    findUniqueBrukerProfilMock.mockResolvedValueOnce({
      ...BRUKER_PROFIL_BASE,
      bonuspoengIDag: 500,
      trumfKronerOre: 20000,
    });
    findManyBrukerKortMock.mockResolvedValueOnce([]);
    aggregateMock
      .mockResolvedValueOnce({ _sum: { poeng: 0 } })
      .mockResolvedValueOnce({ _sum: { trumfKronerOre: 0 } });
    // Bare TRUMF_TIL_EUROBONUS mangler — koden sin `a && b`-vakt må også
    // dekke at bare ÉN av de to satsene er borte, ikke bare "begge borte".
    hentAktivSatsMock.mockImplementation((_kilde: string, poengtype: string) =>
      Promise.resolve(poengtype === 'TRUMF_TIL_EUROBONUS' ? null : TRUMF_OVERFORINGSGRENSE_SATS),
    );

    const html = renderToStaticMarkup(await HjemSide());

    expect(html).toContain('500');
  });

  it('fail gracefully (skal ikke skje): BEGGE Trumf-satsene manglende gir 0 overført i stedet for å krasje', async () => {
    findUniqueBrukerProfilMock.mockResolvedValueOnce({
      ...BRUKER_PROFIL_BASE,
      bonuspoengIDag: 500,
      trumfKronerOre: 20000,
    });
    findManyBrukerKortMock.mockResolvedValueOnce([]);
    aggregateMock
      .mockResolvedValueOnce({ _sum: { poeng: 0 } })
      .mockResolvedValueOnce({ _sum: { trumfKronerOre: 0 } });
    hentAktivSatsMock.mockResolvedValue(null);

    const html = renderToStaticMarkup(await HjemSide());

    // Siden-kallet krasjer ikke, og "poeng nå" blir bare 500 (bonuspoengIDag),
    // ikke 500 + et Trumf-bidrag som ikke kunne regnes ut.
    expect(html).toContain('500');
  });
});
