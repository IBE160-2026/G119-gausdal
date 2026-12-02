import Link from 'next/link';
import { krevSesjon } from '../krev-sesjon';
import { db } from '../db';
import { formaterTall } from '../norsk-format';
import { nermesteFlyPremiumNiva } from '../../domain/fly-premium';
import Hovedtallkort from '../components/hovedtallkort';
import Malkort from '../components/malkort';

const AMEX_ELITE_KODE = 'amex-elite';
const MASTERCARD_PREMIUM_KODE = 'mastercard-premium';

// UX-DR12: ordrett tempotekst — ingen `Kjøp`-tabell finnes før Epic 2, så
// dette er fast tekst, ikke betinget logikk ennå. Se spec-1-6 Boundaries.
const TEMPOLINJE_TEKST = 'Ingen dato ennå: du har ikke registrert kjøp de siste fire ukene.';

// FR-2 / FR-3 / FR-4 / UX-DR5 / UX-DR6 / UX-DR12: Hjem. `(app)/layout.tsx`
// har allerede sjekket at BrukerProfil finnes og at `poengmal` er satt før
// denne siden rendres (omdirigerer til /oppsett eller /oppsett/mal
// ellers) — se spec-1-6 Code Map ("bonuspoengIDag er alltid satt når
// poengmal er satt", samme `update`-kall i oppsett/mal/handlinger.ts).
export default async function HjemSide() {
  const sesjon = await krevSesjon();
  const brukerId = sesjon.user.id;

  const [brukerProfil, brukerKort, kortpoengSum] = await Promise.all([
    db.brukerProfil.findUnique({ where: { brukerId } }),
    db.brukerKort.findMany({ where: { brukerId }, include: { kort: true } }),
    // Story 2.4 (AR-6): «poeng nå» = startverdi + SUM(brukerens KORT-
    // Poengtransaksjon.poeng). Trumf-poeng telles IKKE inn her ennå (bare
    // OVERFØRTE Trumf-poeng skal telle — det skillet bygges i Epic 3), de
    // vises bare i Poengfordelingen rett etter lagring (spec-2-4
    // Boundaries).
    db.poengtransaksjon.aggregate({
      where: { kilde: 'KORT', kjop: { brukerId } },
      _sum: { poeng: true },
    }),
  ]);

  // Skal ikke skje (layout.tsx redirecter ellers) — defensivt fallback i
  // stedet for å krasje siden hvis det likevel gjør det (f.eks. en
  // forbigående DB-feil mellom layoutets sjekk og denne).
  if (!brukerProfil || brukerProfil.poengmal === null) {
    return null;
  }

  const poengmal = brukerProfil.poengmal;
  const poengNa = (brukerProfil.bonuspoengIDag ?? 0) + (kortpoengSum._sum.poeng ?? 0);

  // Boundaries: Companion Ticket/Fly Premium-kortene re-sjekkes mot de
  // faktiske BrukerKort-radene her, ikke bare det lagrede flagget — kortet
  // kan ha blitt fjernet igjen via /oppsett siden Story 1.4s lagreOppsett
  // erstatter BrukerKort helt.
  const kortKoder = new Set(brukerKort.map((bk) => bk.kort.kode));
  const harAmexElite = kortKoder.has(AMEX_ELITE_KODE);
  const harMastercardPremium = kortKoder.has(MASTERCARD_PREMIUM_KODE);

  const visCompanionTicket = brukerProfil.harCompanionTicket && harAmexElite;
  const visFlyPremium = brukerProfil.harFlyPremium && harMastercardPremium;

  let flyPremiumStatus = '';
  if (visFlyPremium) {
    // Boundaries: hvis harFlyPremium er sann men bonuspoengSiste12Mnd
    // uventet er null (skal ikke skje, Story 1.5 krever verdien når
    // harFlyPremium er sann), behandles den som 0 i stedet for å krasje.
    const { niva, gjenstaende } = nermesteFlyPremiumNiva(brukerProfil.bonuspoengSiste12Mnd ?? 0);
    flyPremiumStatus =
      gjenstaende > 0
        ? `${formaterTall(gjenstaende)} poeng igjen til ${formaterTall(niva)}.`
        : `Du har nådd ${formaterTall(niva)} poeng.`;
  }

  return (
    <main>
      <h1>Hjem</h1>

      <Hovedtallkort poengNa={poengNa} poengmal={poengmal} />

      <p className="tempolinje">{TEMPOLINJE_TEKST}</p>

      <Link href="/registrer-kjop" className="knapp-sekundaer">
        Registrer kjøp
      </Link>

      <div className="malkort-liste">
        <Malkort
          tittel="Poengmål"
          status={`${formaterTall(poengNa)} av ${formaterTall(poengmal)} poeng.`}
        />

        {/* Boundaries: ingen utløpsdato — FR-19s dato er ikke fanget noe
            sted i skjemaet før Story 7.1 bygger det. */}
        {visCompanionTicket && (
          <Malkort tittel="Companion Ticket" status="Spores. Ingen utløpsdato registrert ennå." />
        )}

        {visFlyPremium && <Malkort tittel="Fly Premium" status={flyPremiumStatus} />}
      </div>
    </main>
  );
}
