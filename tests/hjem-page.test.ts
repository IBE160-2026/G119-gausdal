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
  kjopAggregateMock,
  krevSesjonMock,
  hentAktivSatsMock,
} = vi.hoisted(() => ({
  findUniqueBrukerProfilMock: vi.fn(),
  findManyBrukerKortMock: vi.fn(),
  aggregateMock: vi.fn(),
  kjopAggregateMock: vi.fn(),
  krevSesjonMock: vi.fn(),
  hentAktivSatsMock: vi.fn(),
}));

vi.mock('../src/app/db', () => ({
  db: {
    brukerProfil: { findUnique: findUniqueBrukerProfilMock },
    brukerKort: { findMany: findManyBrukerKortMock },
    poengtransaksjon: { aggregate: aggregateMock },
    // Annelis forslag 2026-12-06 (FR-19): Companion Ticket-forbruket
    // regnes fra db.kjop.aggregate (SUM belopOre), ikke poengtransaksjon.
    kjop: { aggregate: kjopAggregateMock },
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
  companionTicketUtlopsdato: null,
};

describe('HjemSide (Story 2.4, AR-6)', () => {
  beforeEach(() => {
    findUniqueBrukerProfilMock.mockReset();
    findManyBrukerKortMock.mockReset();
    aggregateMock.mockReset();
    kjopAggregateMock.mockReset();
    krevSesjonMock.mockReset();
    hentAktivSatsMock.mockReset();
    krevSesjonMock.mockResolvedValue({ user: { id: 'bruker-1' } });
    hentAktivSatsMock.mockImplementation((_kilde: string, poengtype: string) =>
      Promise.resolve(
        poengtype === 'TRUMF_TIL_EUROBONUS' ? TRUMF_TIL_EUROBONUS_SATS : TRUMF_OVERFORINGSGRENSE_SATS,
      ),
    );
    // Standard-fallback for aggregat-kall utover de to (KORT/TRUMF) testene
    // selv styrer med .mockResolvedValueOnce — det tredje poengtransaksjon-
    // kallet (Mastercard-KORT-sum, Annelis forslag 2026-12-06) og
    // kjop.aggregate (Amex-forbruk-sum) faller tilbake til dette, med
    // mindre en test eksplisitt overstyrer.
    aggregateMock.mockResolvedValue({ _sum: { poeng: 0, trumfKronerOre: 0 } });
    kjopAggregateMock.mockResolvedValue({ _sum: { belopOre: 0 } });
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

  // Annelis forslag 2026-12-06 (FR-19): Companion Ticket skal faktisk spore
  // forbruk, ikke bare vise en fast "Spores."-tekst.
  it('Companion Ticket: startverdi + SUM(belopOre) fra Amex-kjøp, nøyaktig på 150 000 kr', async () => {
    findUniqueBrukerProfilMock.mockResolvedValueOnce({
      ...BRUKER_PROFIL_BASE,
      harCompanionTicket: true,
      amexForbrukOre: 100_000_00, // 100 000 kr startverdi
    });
    findManyBrukerKortMock.mockResolvedValueOnce([{ kort: { kode: 'amex-elite' } }]);
    kjopAggregateMock.mockResolvedValueOnce({ _sum: { belopOre: 50_000_00 } }); // 50 000 kr fra registrerte kjøp

    const html = renderToStaticMarkup(await HjemSide());

    // 100 000 + 50 000 = 150 000 kr -- nøyaktig på grensen, 0 gjenstående.
    expect(html).toContain('Du har nådd 150 000 kr brukt på Amex.');
  });

  it('Companion Ticket: mellom grensene viser gjenstående beløp mot neste grense', async () => {
    findUniqueBrukerProfilMock.mockResolvedValueOnce({
      ...BRUKER_PROFIL_BASE,
      harCompanionTicket: true,
      amexForbrukOre: 150_000_00,
    });
    findManyBrukerKortMock.mockResolvedValueOnce([{ kort: { kode: 'amex-elite' } }]);
    kjopAggregateMock.mockResolvedValueOnce({ _sum: { belopOre: 50_000_00 } }); // 200 000 kr totalt

    const html = renderToStaticMarkup(await HjemSide());

    expect(html).toContain('200 000 kr brukt på Amex. 100 000 kr igjen til 300 000 kr.');
  });

  // Annelis forslag 2026-12-06: under 150 000 kr er INGEN billett opptjent
  // ennå -- ingen fremgangstekst eller utløpsdato gir mening før da.
  it('Companion Ticket: under 150 000 kr viser "Ingen Companion Ticket opptjent."', async () => {
    findUniqueBrukerProfilMock.mockResolvedValueOnce({
      ...BRUKER_PROFIL_BASE,
      harCompanionTicket: true,
      amexForbrukOre: 0,
    });
    findManyBrukerKortMock.mockResolvedValueOnce([{ kort: { kode: 'amex-elite' } }]);
    kjopAggregateMock.mockResolvedValueOnce({ _sum: { belopOre: 120_000_00 } }); // 120 000 kr

    const html = renderToStaticMarkup(await HjemSide());

    expect(html).toContain('Ingen Companion Ticket opptjent.');
    expect(html).not.toContain('kr igjen til');
    // Annelis forslag 2026-12-06: ingen progresjonsbar før billetten faktisk
    // er opptjent -- "en bar som viser progresjon til neste companion
    // ticket HVIS man allerede har en".
    expect(html).not.toContain('malkort__fremdriftsbar');
  });

  // Annelis forslag 2026-12-06: "en bar som viser progresjon til neste
  // companion ticket hvis man allerede har en" -- progresjonsbaren vises
  // bare etter at den første billetten er opptjent, mot neste grense.
  it('Companion Ticket: viser progresjonsbar mot neste grense når billetten er opptjent', async () => {
    findUniqueBrukerProfilMock.mockResolvedValueOnce({
      ...BRUKER_PROFIL_BASE,
      harCompanionTicket: true,
      amexForbrukOre: 225_000_00, // halvveis mellom 150 000 og 300 000 kr
    });
    findManyBrukerKortMock.mockResolvedValueOnce([{ kort: { kode: 'amex-elite' } }]);
    kjopAggregateMock.mockResolvedValueOnce({ _sum: { belopOre: 0 } });

    const html = renderToStaticMarkup(await HjemSide());

    expect(html).toContain('class="malkort__fremdriftsbar"');
    expect(html).toContain('aria-label="225 000 av 300 000 kr brukt på Amex"');
    expect(html).toContain('width:50%');
  });

  // Annelis forslag 2026-12-06 (FR-19): utløpsdatoen settes på Meg
  // (companion-ticket-form.tsx) og skal vises på Hjem når den er satt --
  // over grensen, siden utløpsdato bare gir mening når billetten er opptjent.
  it('Companion Ticket: viser faktisk utløpsdato når den er satt', async () => {
    findUniqueBrukerProfilMock.mockResolvedValueOnce({
      ...BRUKER_PROFIL_BASE,
      harCompanionTicket: true,
      amexForbrukOre: 200_000_00,
      companionTicketUtlopsdato: new Date('2027-03-15T00:00:00.000Z'),
    });
    findManyBrukerKortMock.mockResolvedValueOnce([{ kort: { kode: 'amex-elite' } }]);
    kjopAggregateMock.mockResolvedValueOnce({ _sum: { belopOre: 0 } });

    const html = renderToStaticMarkup(await HjemSide());

    expect(html).toContain('Utløper 15. mars 2027.');
    expect(html).not.toContain('ikke satt ennå');
  });

  it('Companion Ticket: viser "ikke satt ennå" når ingen utløpsdato er registrert', async () => {
    findUniqueBrukerProfilMock.mockResolvedValueOnce({
      ...BRUKER_PROFIL_BASE,
      harCompanionTicket: true,
      amexForbrukOre: 200_000_00,
      companionTicketUtlopsdato: null,
    });
    findManyBrukerKortMock.mockResolvedValueOnce([{ kort: { kode: 'amex-elite' } }]);
    kjopAggregateMock.mockResolvedValueOnce({ _sum: { belopOre: 0 } });

    const html = renderToStaticMarkup(await HjemSide());

    expect(html).toContain('Utløpsdato er ikke satt ennå.');
  });

  it('Companion Ticket skjules når brukeren ikke har Amex Elite (selv om harCompanionTicket er sann)', async () => {
    findUniqueBrukerProfilMock.mockResolvedValueOnce({
      ...BRUKER_PROFIL_BASE,
      harCompanionTicket: true,
      amexForbrukOre: 200_000_00,
    });
    findManyBrukerKortMock.mockResolvedValueOnce([{ kort: { kode: 'mastercard-premium' } }]);

    const html = renderToStaticMarkup(await HjemSide());

    expect(html).not.toContain('Companion Ticket');
  });

  // Annelis forslag 2026-12-06 (FR-20): Fly Premium skal legge til KORT-poeng
  // fra registrerte Mastercard Premium-kjøp, ikke bare den statiske
  // startverdien.
  it('Fly Premium: startverdi + SUM(KORT-poeng) fra Mastercard-kjøp', async () => {
    findUniqueBrukerProfilMock.mockResolvedValueOnce({
      ...BRUKER_PROFIL_BASE,
      harFlyPremium: true,
      bonuspoengSiste12Mnd: 50000,
    });
    findManyBrukerKortMock.mockResolvedValueOnce([{ kort: { kode: 'mastercard-premium' } }]);
    aggregateMock
      .mockResolvedValueOnce({ _sum: { poeng: 0 } }) // KORT-sum (poengNa)
      .mockResolvedValueOnce({ _sum: { trumfKronerOre: 0 } }) // TRUMF-sum
      .mockResolvedValueOnce({ _sum: { poeng: 30000 } }); // Mastercard-KORT-sum (Fly Premium)

    const html = renderToStaticMarkup(await HjemSide());

    // 50 000 + 30 000 = 80 000 -- nærmeste nivå er 125 000, 45 000 gjenstår.
    expect(html).toContain('Nivå 2. 45 000 poeng igjen til 125 000.');
  });

  // Annelis forslag 2026-12-06: "en bar som viser progresjon til neste nivå
  // på flypremium og nåværende nivå" -- ulikt Companion Ticket vises denne
  // alltid når visFlyPremium er sann (nivå 1 er "0+", alltid oppnådd).
  it('Fly Premium: viser nåværende nivå og progresjonsbar mot neste nivå', async () => {
    findUniqueBrukerProfilMock.mockResolvedValueOnce({
      ...BRUKER_PROFIL_BASE,
      harFlyPremium: true,
      bonuspoengSiste12Mnd: 100000, // midt i nivå 2 (75 000->125 000)
    });
    findManyBrukerKortMock.mockResolvedValueOnce([{ kort: { kode: 'mastercard-premium' } }]);
    aggregateMock
      .mockResolvedValueOnce({ _sum: { poeng: 0 } })
      .mockResolvedValueOnce({ _sum: { trumfKronerOre: 0 } })
      .mockResolvedValueOnce({ _sum: { poeng: 0 } });

    const html = renderToStaticMarkup(await HjemSide());

    expect(html).toContain('Nivå 2.');
    expect(html).toContain('class="malkort__fremdriftsbar"');
    expect(html).toContain('aria-label="Nivå 2: 100 000 av 125 000 poeng"');
    expect(html).toContain('width:50%');
  });

  it('Fly Premium: på høyeste nivå viser en full progresjonsbar', async () => {
    findUniqueBrukerProfilMock.mockResolvedValueOnce({
      ...BRUKER_PROFIL_BASE,
      harFlyPremium: true,
      bonuspoengSiste12Mnd: 250000,
    });
    findManyBrukerKortMock.mockResolvedValueOnce([{ kort: { kode: 'mastercard-premium' } }]);
    aggregateMock
      .mockResolvedValueOnce({ _sum: { poeng: 0 } })
      .mockResolvedValueOnce({ _sum: { trumfKronerOre: 0 } })
      .mockResolvedValueOnce({ _sum: { poeng: 0 } });

    const html = renderToStaticMarkup(await HjemSide());

    expect(html).toContain('Nivå 4.');
    expect(html).toContain('aria-label="Nivå 4 nådd"');
    expect(html).toContain('width:100%');
  });
});
