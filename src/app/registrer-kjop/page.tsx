import Link from 'next/link';
import { krevFullfortOppsett } from '../krev-sesjon';
import { db } from '../db';
import RegistrerKjopForm from './registrer-kjop-form';
import Kjopsrad from '../components/kjopsrad';

// Spec-2-5: antall nyeste kjøp som vises i "Nylige kjøp" på denne siden
// (Annelis 2026-12-04-ønske om å se historikken rett etter lagring, ikke
// bare på Kjøp-fanen).
const NYLIGE_KJOP_ANTALL = 5;

// Statisk id holder siden det bare finnes én "Nylige kjøp"-seksjon per side
// (ikke useId() — denne siden er en async Server Component, og trenger
// ikke den krasjsikre uniciteten useId() gir for gjentatte instanser).
const NYLIGE_KJOP_TITTEL_ID = 'nylige-kjop-tittel';

// Samme AR-6-utregning som (app)/kjop/page.tsx — duplisert med vilje (ikke
// trukket ut i en egen delt fil) siden spec-2-5s Code Map avgrenser denne
// historien til disse fire filene.
function beregnKjopsradPoeng(poengtransaksjoner: { kilde: string; poeng: number }[]) {
  const kortPoeng = poengtransaksjoner.find((rad) => rad.kilde === 'KORT')?.poeng ?? 0;
  const trumfPoeng = poengtransaksjoner.find((rad) => rad.kilde === 'TRUMF')?.poeng ?? 0;

  return { kortPoeng, trumfPoeng };
}

// FR-8 / UX-DR3: frittstående rute UTENFOR (app)-rutegruppen, fast
// primærknapp i stedet for fanelinjen (samme mønster som
// src/app/oppsett/page.tsx) — nådd via "Registrer kjøp"-knapper på Hjem
// og Kjøp. krevFullfortOppsett() (src/app/krev-sesjon.ts) er den samme
// sjekken (app)/layout.tsx bruker, flyttet dit for gjenbruk siden denne
// siden ikke ligger under den rutegruppen.
export default async function RegistrerKjopSide() {
  const sesjon = await krevFullfortOppsett();
  const brukerId = sesjon.user.id;

  const [brukerKort, butikker, nyligeKjop] = await Promise.all([
    db.brukerKort.findMany({ where: { brukerId }, include: { kort: true } }),
    db.butikk.findMany({ orderBy: { navn: 'asc' } }),
    // Spec-2-5: samme sortering (nyeste kjøpsdato først, createdAt som
    // fallback) og brukerfilter (NFR-9/AR-8) som Kjøp-fanen, men begrenset
    // til de NYLIGE_KJOP_ANTALL nyeste.
    db.kjop.findMany({
      where: { brukerId },
      include: { poengtransaksjoner: true, kort: true },
      orderBy: [{ kjopsdato: 'desc' }, { createdAt: 'desc' }, { id: 'desc' }],
      take: NYLIGE_KJOP_ANTALL,
    }),
  ]);

  return (
    <main className="skall-innhold skall-innhold--med-knapp-fast">
      <h1>Registrer kjøp</h1>

      {/* Annelis forslag 2026-12-06: tilbake til Hjem -- denne siden ligger
          UTENFOR (app)-rutegruppen (se kommentaren over komponenten) og har
          derfor ingen fanelinje å navigere tilbake med. Samme
          .knapp-sekundaer-stil som "Registrer kjøp"-lenken på Hjem/Kjøp,
          ikke fast posisjonert (den faste bunnplassen er allerede
          Lagre-knappens, .knapp-fast i RegistrerKjopForm). */}
      <Link href="/" className="knapp-sekundaer">
        Tilbake til Hjem
      </Link>

      <RegistrerKjopForm
        kort={brukerKort.map((bk) => ({ id: bk.kort.id, navn: bk.kort.navn }))}
        butikker={butikker.map((butikk) => butikk.navn)}
      />

      {nyligeKjop.length > 0 && (
        // Boundaries: utelatt helt (ikke en tom seksjon) når brukeren
        // ikke har noen kjøp ennå.
        <section aria-labelledby={NYLIGE_KJOP_TITTEL_ID} className="kjopsrad-liste">
          <h2 id={NYLIGE_KJOP_TITTEL_ID}>Nylige kjøp</h2>
          <ul>
            {nyligeKjop.map((rad) => {
              const { kortPoeng, trumfPoeng } = beregnKjopsradPoeng(rad.poengtransaksjoner);

              return (
                <Kjopsrad
                  key={rad.id}
                  id={rad.id}
                  butikk={rad.butikk}
                  dato={rad.kjopsdato}
                  belopOre={rad.belopOre}
                  kortNavn={rad.kort.navn}
                  kortPoeng={kortPoeng}
                  trumfPoeng={trumfPoeng}
                />
              );
            })}
          </ul>
        </section>
      )}
    </main>
  );
}
