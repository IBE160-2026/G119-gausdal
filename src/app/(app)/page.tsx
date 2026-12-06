import Link from 'next/link';
import { krevSesjon } from '../krev-sesjon';
import { db } from '../db';
import { formaterDato, formaterTall } from '../norsk-format';
import { flyPremiumBand, nermesteFlyPremiumNiva } from '../../domain/fly-premium';
import {
  companionTicketBand,
  harOpptjentCompanionTicket,
  nermesteCompanionTicketGrense,
} from '../../domain/companion-ticket';
import { beregnOverfortOgVentendeTrumfPoeng } from '../../domain/trumf';
import { hentAktivSats } from '../registrer-kjop/sats';
import Hovedtallkort from '../components/hovedtallkort';
import Malkort, { type MalkortFremgang } from '../components/malkort';
import Velkomstboble from '../components/velkomstboble';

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

  const [
    brukerProfil,
    brukerKort,
    kortpoengSum,
    trumfKronerSum,
    trumfTilEurobonusSats,
    overforingsgrenseSats,
    amexForbrukSum,
    mastercardKortpoengSum,
  ] = await Promise.all([
      db.brukerProfil.findUnique({ where: { brukerId } }),
      db.brukerKort.findMany({ where: { brukerId }, include: { kort: true } }),
      // Story 2.4 (AR-6): «poeng nå» = startverdi + SUM(brukerens KORT-
      // Poengtransaksjon.poeng).
      db.poengtransaksjon.aggregate({
        where: { kilde: 'KORT', kjop: { brukerId } },
        _sum: { poeng: true },
      }),
      // Story 3.2 (FR-17): totalt opptjente Trumf-kroner regnes fra
      // allerede lagrede Poengtransaksjon-rader (AR-6: aldri regnet om fra
      // kjøpshistorikken på nytt), lagt til startverdien under.
      db.poengtransaksjon.aggregate({
        where: { kilde: 'TRUMF', kjop: { brukerId } },
        _sum: { trumfKronerOre: true },
      }),
      hentAktivSats('Trumf', 'TRUMF_TIL_EUROBONUS'),
      hentAktivSats('Trumf', 'TRUMF_OVERFORINGSGRENSE'),
      // Annelis forslag 2026-12-06 (FR-19): Companion Ticket-forbruket skal
      // spores -- startverdien pluss summen av BELØPET (ikke poeng, se
      // domain/companion-ticket.ts) på alle registrerte kjøp gjort med Amex
      // Elite (AR-6: aldri regnet om fra kjøpshistorikken på nytt utenom
      // selve summeringen). Filtrert via relasjonen (`kort: { kode }`), ikke
      // et eget, sekvensielt kort-oppslag først.
      db.kjop.aggregate({
        where: { brukerId, kort: { kode: AMEX_ELITE_KODE } },
        _sum: { belopOre: true },
      }),
      // Samme forslag (FR-20): Fly Premium-poengene skal også telle med
      // KORT-poeng fra registrerte kjøp gjort med Mastercard Premium, ikke
      // bare den statiske startverdien som før.
      db.poengtransaksjon.aggregate({
        where: { kilde: 'KORT', kjop: { brukerId, kort: { kode: MASTERCARD_PREMIUM_KODE } } },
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

  // Story 3.2 (FR-17): skal ikke skje (begge satsene er seedet, se
  // prisma/seed.ts) — fail gracefully i stedet for å krasje hele Hjem hvis
  // en av dem likevel mangler, samme filosofi som brukerProfil-sjekken over.
  const trumfKronerOpptjentOre = (brukerProfil.trumfKronerOre ?? 0) + (trumfKronerSum._sum.trumfKronerOre ?? 0);
  const { overfortPoeng, ventendePoeng, ventendeKronerOre } =
    trumfTilEurobonusSats && overforingsgrenseSats
      ? beregnOverfortOgVentendeTrumfPoeng(
          trumfKronerOpptjentOre,
          overforingsgrenseSats.verdi.toNumber(),
          trumfTilEurobonusSats.verdi.toNumber(),
          brukerProfil.trumfKoblet,
        )
      : { overfortPoeng: 0, ventendePoeng: 0, ventendeKronerOre: 0 };

  const poengNa = (brukerProfil.bonuspoengIDag ?? 0) + (kortpoengSum._sum.poeng ?? 0) + overfortPoeng;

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
  // Annelis forslag 2026-12-06: progresjonsbar som viser nåværende nivå og
  // fremgang mot neste -- ulikt Companion Ticket, alltid satt når
  // visFlyPremium er sann (nivå 1 er "0+", alltid oppnådd fra start).
  let flyPremiumFremgang: MalkortFremgang | undefined;
  if (visFlyPremium) {
    // Boundaries: hvis harFlyPremium er sann men bonuspoengSiste12Mnd
    // uventet er null (skal ikke skje, Story 1.5 krever verdien når
    // harFlyPremium er sann), behandles den som 0 i stedet for å krasje.
    // Annelis forslag 2026-12-06: legger til KORT-poeng fra registrerte
    // Mastercard Premium-kjøp, ikke bare den statiske startverdien.
    const flyPremiumPoengTotal =
      (brukerProfil.bonuspoengSiste12Mnd ?? 0) + (mastercardKortpoengSum._sum.poeng ?? 0);
    const { niva, gjenstaende } = nermesteFlyPremiumNiva(flyPremiumPoengTotal);
    const { naverendeNiva, bandStart, bandSlutt } = flyPremiumBand(flyPremiumPoengTotal);
    flyPremiumStatus =
      gjenstaende > 0
        ? `Nivå ${naverendeNiva}. ${formaterTall(gjenstaende)} poeng igjen til ${formaterTall(niva)}.`
        : `Nivå ${naverendeNiva}. Du har nådd ${formaterTall(niva)} poeng.`;

    const erMaksNiva = bandStart === bandSlutt;
    flyPremiumFremgang = {
      prosent: erMaksNiva
        ? 100
        : Math.min(100, Math.max(0, ((flyPremiumPoengTotal - bandStart) / (bandSlutt - bandStart)) * 100)),
      skjermleserTekst: erMaksNiva
        ? `Nivå ${naverendeNiva} nådd`
        : `Nivå ${naverendeNiva}: ${formaterTall(flyPremiumPoengTotal)} av ${formaterTall(bandSlutt)} poeng`,
    };
  }

  let companionTicketStatus = '';
  // Annelis forslag 2026-12-06: progresjonsbar mot NESTE billett -- bare
  // satt når den første billetten faktisk er opptjent (se
  // harOpptjentCompanionTicket under), siden "fremgang" ikke gir mening
  // før da (vises i stedet som "Ingen Companion Ticket opptjent.").
  let companionTicketFremgang: MalkortFremgang | undefined;
  if (visCompanionTicket) {
    // Annelis forslag 2026-12-06 (FR-19): forbruket spores nå faktisk, i
    // stedet for en fast "Spores."-tekst. Startverdi + SUM(belopOre) fra
    // registrerte Amex Elite-kjøp -- bevisst IKKE ekte Amex-forbruk (Amex
    // kan brukes steder appen ikke registrerer kjøp i), en kjent,
    // akseptert avgrensning (se spec).
    const amexForbrukTotalOre = (brukerProfil.amexForbrukOre ?? 0) + (amexForbrukSum._sum.belopOre ?? 0);

    // Annelis forslag 2026-12-06: under 150 000 kr er INGEN billett opptjent
    // ennå (ulikt Fly Premiums "nivå 1 = 0+") -- ingen fremgangstekst eller
    // utløpsdato gir mening før da.
    if (!harOpptjentCompanionTicket(amexForbrukTotalOre)) {
      companionTicketStatus = 'Ingen Companion Ticket opptjent.';
    } else {
      const { grenseOre, gjenstaendeOre } = nermesteCompanionTicketGrense(amexForbrukTotalOre);
      const forbrukKr = formaterTall(Math.floor(amexForbrukTotalOre / 100));
      const grenseKr = formaterTall(Math.floor(grenseOre / 100));
      // Annelis forslag 2026-12-06: ekte utløpsdato, satt på Meg
      // (companion-ticket-form.tsx) -- "ikke spores ennå" bare når feltet
      // faktisk er tomt (null), ikke en fast tekst uansett.
      const utlopsdatoTekst =
        brukerProfil.companionTicketUtlopsdato !== null
          ? `Utløper ${formaterDato(brukerProfil.companionTicketUtlopsdato)}.`
          : 'Utløpsdato er ikke satt ennå.';
      companionTicketStatus =
        gjenstaendeOre > 0
          ? `${forbrukKr} kr brukt på Amex. ${formaterTall(Math.floor(gjenstaendeOre / 100))} kr igjen til ${grenseKr} kr. ${utlopsdatoTekst}`
          : `Du har nådd ${grenseKr} kr brukt på Amex. ${utlopsdatoTekst}`;

      const { bandStartOre, bandSluttOre } = companionTicketBand(amexForbrukTotalOre);
      const erMaksBand = bandStartOre === bandSluttOre;
      companionTicketFremgang = {
        prosent: erMaksBand
          ? 100
          : Math.min(
              100,
              Math.max(0, ((amexForbrukTotalOre - bandStartOre) / (bandSluttOre - bandStartOre)) * 100),
            ),
        skjermleserTekst: erMaksBand
          ? `${grenseKr} kr nådd`
          : `${forbrukKr} av ${formaterTall(Math.floor(bandSluttOre / 100))} kr brukt på Amex`,
      };
    }
  }

  return (
    <main>
      <h1>Hjem</h1>

      <Velkomstboble />

      <Hovedtallkort
        poengNa={poengNa}
        poengmal={poengmal}
        ventende={ventendePoeng}
        ventendeKronerOre={ventendeKronerOre}
      />

      <p className="tempolinje">{TEMPOLINJE_TEKST}</p>

      <Link href="/registrer-kjop" className="knapp-sekundaer">
        Registrer kjøp
      </Link>

      <div className="malkort-liste">
        <Malkort
          tittel="Poengmål"
          status={`${formaterTall(poengNa)} av ${formaterTall(poengmal)} poeng.`}
        />

        {visCompanionTicket && (
          <Malkort
            tittel="Companion Ticket"
            status={companionTicketStatus}
            fremgang={companionTicketFremgang}
          />
        )}

        {visFlyPremium && (
          <Malkort tittel="Fly Premium" status={flyPremiumStatus} fremgang={flyPremiumFremgang} />
        )}
      </div>
    </main>
  );
}
