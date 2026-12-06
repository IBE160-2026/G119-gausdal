import Link from 'next/link';
import { krevSesjon } from '../../krev-sesjon';
import { db } from '../../db';
import { formaterDato, formaterTall } from '../../norsk-format';
import { harOpptjentCompanionTicket } from '../../../domain/companion-ticket';
import { beregnOverfortOgVentendeTrumfPoeng, type OverfortOgVentendeTrumfPoeng } from '../../../domain/trumf';
import { hentAktivSats } from '../../registrer-kjop/sats';
import LoggUtKnapp from './logg-ut-knapp';
import SaldoForm from './saldo-form';
import ByttPassordForm from './bytt-passord-form';
import AmexForbrukForm from './amex-forbruk-form';
import MastercardPoengForm from './mastercard-poeng-form';
import TrumfKronerForm from './trumf-kroner-form';
import CompanionTicketForm from './companion-ticket-form';

const AMEX_ELITE_KODE = 'amex-elite';
const MASTERCARD_PREMIUM_KODE = 'mastercard-premium';

// FR-19 (Annelis forslag 2026-12-06): dato-only yyyy-mm-dd-streng fra en
// Date, samme UTC-tolkning som (app)/kjop/[id]/page.tsx' egen
// datoTilStreng -- en dato lagret som UTC-midnatt skal forhåndsutfylles med
// SAMME kalenderdag, uten tidssone-forskyvning. Duplisert hit (ikke
// importert derfra), samme "liten, route-scoped hjelpefunksjon"-mønster som
// resten av appen allerede bruker.
function datoTilStreng(dato: Date | null | undefined): string {
  if (dato === null || dato === undefined) {
    return '';
  }

  const ar = dato.getUTCFullYear();
  const maned = String(dato.getUTCMonth() + 1).padStart(2, '0');
  const dag = String(dato.getUTCDate()).padStart(2, '0');
  return `${ar}-${maned}-${dag}`;
}

// FR-1 / FR-2 / FR-3 / FR-4 / FR-5 / FR-6: Meg er en ekte Server Component
// (Story 1.3s plassholder er historisk) — henter BrukerProfil+BrukerKort
// via krevSesjon()+db, samme mønster som (app)/page.tsx (Hjem) og
// oppsett/page.tsx. Viser kontoens e-post (fra sesjonen, ingen ny
// database-spørring) + ByttPassordForm (spec-1-8), en lesbar oppsummering
// av kort/Trumf/SkyTeam/mål, en "Endre oppsett"-lenke til de eksisterende
// /oppsett-/oppsett/mal-skjemaene (uendret, de håndterer forhåndsutfylling
// selv — se spec-1-7 Boundaries), SaldoForm-widgeten for de fire
// startverdiene, og LoggUtKnapp.
export default async function MegSide() {
  const sesjon = await krevSesjon();
  const brukerId = sesjon.user.id;

  const [brukerProfil, brukerKort, amexForbrukSum, trumfKronerSum, trumfTilEurobonusSats, overforingsgrenseSats] =
    await Promise.all([
      db.brukerProfil.findUnique({ where: { brukerId } }),
      db.brukerKort.findMany({
        where: { brukerId },
        include: { kort: true },
        orderBy: { kort: { navn: 'asc' } },
      }),
      // Annelis forslag 2026-12-06 (FR-19): samme forbrukssum som Hjem
      // ((app)/page.tsx) -- brukes til å avgjøre om utløpsdatoen faktisk kan
      // redigeres (billetten må være opptjent, ikke bare "målt mot").
      db.kjop.aggregate({
        where: { brukerId, kort: { kode: AMEX_ELITE_KODE } },
        _sum: { belopOre: true },
      }),
      // Annelis forslag 2026-12-06: samme Trumf-kroner-sum/satser som Hjem
      // ((app)/page.tsx) -- brukes til å vise FELTET for "siden siste
      // overføring" som det samme, allerede riktige "ventende"-tallet
      // Hjems fremdriftsbar viser (restbeløp under 200-kroners-grensen),
      // ikke den rå, evig voksende startverdien isolert.
      db.poengtransaksjon.aggregate({
        where: { kilde: 'TRUMF', kjop: { brukerId } },
        _sum: { trumfKronerOre: true },
      }),
      hentAktivSats('Trumf', 'TRUMF_TIL_EUROBONUS'),
      hentAktivSats('Trumf', 'TRUMF_OVERFORINGSGRENSE'),
    ]);

  // Skal ikke skje ((app)/layout.tsx redirecter til /oppsett eller
  // /oppsett/mal ellers, se spec-1-5/1-6) — defensivt fallback i stedet for
  // å krasje siden hvis det likevel skjer (f.eks. en forbigående DB-feil
  // mellom layoutets sjekk og denne).
  if (!brukerProfil || brukerProfil.poengmal === null) {
    return null;
  }

  const poengmal = brukerProfil.poengmal;
  const kortKoder = new Set(brukerKort.map((bk) => bk.kort.kode));
  const harAmexElite = kortKoder.has(AMEX_ELITE_KODE);
  const harMastercardPremium = kortKoder.has(MASTERCARD_PREMIUM_KODE);
  const kortNavn = brukerKort.map((bk) => bk.kort.navn);

  // Boundaries: samme re-sjekk mot faktiske BrukerKort-rader som Hjem
  // (spec-1-6) — kortet kan ha blitt fjernet igjen via /oppsett siden
  // lagreOppsett erstatter BrukerKort helt.
  const visCompanionTicket = brukerProfil.harCompanionTicket && harAmexElite;
  const visFlyPremium = brukerProfil.harFlyPremium && harMastercardPremium;

  // Annelis forslag 2026-12-06: utløpsdatoen kan ikke redigeres før
  // billetten faktisk er opptjent (150 000 kr brukt på Amex) -- samme
  // grense og samme forbrukssum (startverdi + registrerte Amex-kjøp) som
  // Hjem bruker til å vise fremgangen.
  const amexForbrukTotalOre = (brukerProfil.amexForbrukOre ?? 0) + (amexForbrukSum._sum.belopOre ?? 0);
  const kanRedigereCompanionTicketUtlopsdato =
    visCompanionTicket && harOpptjentCompanionTicket(amexForbrukTotalOre);

  // Annelis forslag 2026-12-06: "Trumf-kroner siden siste overføring" skal
  // vise det SAMME tallet Hjems fremdriftsbar allerede viser riktig --
  // restbeløpet under 200-kroners-grensen, ikke den rå startverdien. Kaller
  // trumfKoblet=true direkte (ikke brukerProfil.trumfKoblet) -- feltet
  // representerer Trumf-kjedens EGEN 200-kroners-syklus, uavhengig av om
  // brukeren har valgt automatisk EuroBonus-overføring eller ikke (samme
  // ubetingede synlighet feltet alltid har hatt, se SaldoForm historisk).
  const trumfKronerOpptjentOre = (brukerProfil.trumfKronerOre ?? 0) + (trumfKronerSum._sum.trumfKronerOre ?? 0);
  // Skal ikke skje (begge satsene er seedet, se prisma/seed.ts) — samme
  // fail-gracefully-filosofi som (app)/page.tsx (Hjem) bruker for samme
  // oppslag.
  const trumfFremgang: OverfortOgVentendeTrumfPoeng =
    trumfTilEurobonusSats && overforingsgrenseSats
      ? beregnOverfortOgVentendeTrumfPoeng(
          trumfKronerOpptjentOre,
          overforingsgrenseSats.verdi.toNumber(),
          trumfTilEurobonusSats.verdi.toNumber(),
          true,
        )
      : { overfortPoeng: 0, ventendePoeng: 0, ventendeKronerOre: 0 };
  const ventendeKronerOre = trumfFremgang.ventendeKronerOre;

  return (
    <main>
      <h1>Meg</h1>

      <section>
        <h2>Konto</h2>
        <p>E-post: {sesjon.user.email}</p>
        <ByttPassordForm />
      </section>

      <section>
        <h2>Oppsett</h2>
        <p>Kort: {kortNavn.length > 0 ? kortNavn.join(', ') : 'Ingen kort valgt.'}</p>
        <p>
          Trumf koblet til EuroBonus med automatisk overføring:{' '}
          {brukerProfil.trumfKoblet ? 'Ja' : 'Nei'}
        </p>
        <p>
          SkyTeam: {brukerProfil.kunSas ? 'Bare SAS' : 'Også andre SkyTeam-selskaper'}
        </p>
        <p>Poengmål: {formaterTall(poengmal)} poeng</p>
        {visCompanionTicket && <p>Companion Ticket: Ja</p>}
        {visFlyPremium && <p>Fly Premium: Ja</p>}
        <Link href="/oppsett">Endre oppsett</Link>
      </section>

      <section>
        <h2>Oppdater saldoer</h2>
        <p>Sist oppdatert {formaterDato(brukerProfil.updatedAt)}.</p>
        <SaldoForm
          poengmal={poengmal}
          harCompanionTicket={brukerProfil.harCompanionTicket}
          harFlyPremium={brukerProfil.harFlyPremium}
          bonuspoengIDag={brukerProfil.bonuspoengIDag}
          bonuspoengSiste12Mnd={brukerProfil.bonuspoengSiste12Mnd}
          amexForbrukOre={brukerProfil.amexForbrukOre}
          trumfKronerOre={brukerProfil.trumfKronerOre}
        />
      </section>

      {/* Annelis forslag 2026-12-06: Mastercard-poengene i sin egen
          seksjon med egen Lagre-knapp -- en delt knapp med Trumf-kroner/
          Bonuspoeng i dag i SaldoForm gjorde det uklart om feltet faktisk
          ble lagret. Samme betingelse (harFlyPremium) som den tidligere
          fieldseten i SaldoForm hadde. */}
      {brukerProfil.harFlyPremium && (
        <section>
          <h2>Mastercard Premium</h2>
          <MastercardPoengForm bonuspoengSiste12Mnd={brukerProfil.bonuspoengSiste12Mnd} />
        </section>
      )}

      {/* Annelis forslag 2026-12-06: Amex-forbruket og Companion
          Ticket-utløpsdatoen hører sammen (begge American Express/Amex
          Elite) -- derfor i samme seksjon, ikke spredt i SaldoForm og en
          separat "Companion Ticket"-seksjon som før. Utløpsdato-feltet vises
          bare når billetten faktisk er opptjent (150 000 kr brukt på Amex),
          ikke bare når Companion Ticket er et valgt mål. */}
      <section>
        <h2>American Express (Amex Elite)</h2>
        <AmexForbrukForm amexForbrukOre={brukerProfil.amexForbrukOre} />
        {kanRedigereCompanionTicketUtlopsdato && (
          <CompanionTicketForm utlopsdato={datoTilStreng(brukerProfil.companionTicketUtlopsdato)} />
        )}
      </section>

      {/* Annelis forslag 2026-12-06: egen seksjon med egen Lagre-knapp,
          samme utskilling som Mastercard/American Express. Viser samme
          "ventende" (restbeløp under 200-kroners-grensen) tall som Hjems
          fremdriftsbar allerede regner ut riktig -- ikke den rå,
          evig voksende startverdien isolert. */}
      <section>
        <h2>Trumf</h2>
        <TrumfKronerForm trumfKronerOre={ventendeKronerOre} />
      </section>

      <LoggUtKnapp />
    </main>
  );
}
