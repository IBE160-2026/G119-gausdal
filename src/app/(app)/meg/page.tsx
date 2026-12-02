import Link from 'next/link';
import { krevSesjon } from '../../krev-sesjon';
import { db } from '../../db';
import { formaterDato, formaterTall } from '../../norsk-format';
import LoggUtKnapp from './logg-ut-knapp';
import SaldoForm from './saldo-form';
import ByttPassordForm from './bytt-passord-form';

const AMEX_ELITE_KODE = 'amex-elite';
const MASTERCARD_PREMIUM_KODE = 'mastercard-premium';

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

  const [brukerProfil, brukerKort] = await Promise.all([
    db.brukerProfil.findUnique({ where: { brukerId } }),
    db.brukerKort.findMany({
      where: { brukerId },
      include: { kort: true },
      orderBy: { kort: { navn: 'asc' } },
    }),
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

      <LoggUtKnapp />
    </main>
  );
}
