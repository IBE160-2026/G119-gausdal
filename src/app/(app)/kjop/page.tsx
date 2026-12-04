import Link from 'next/link';
import { krevSesjon } from '../../krev-sesjon';
import { db } from '../../db';
import Kjopsrad from '../../components/kjopsrad';

// FR-11 / UX-DR10 / UX-DR12 / NFR-9/AR-8 (spec-2-5): Kjøp-fanen viser ALLE
// brukerens registrerte kjøp, nyeste kjøpsDATO først (ikke
// registreringstidspunkt — createdAt er bare fallback for likt datert
// kjøp), eller en tom tilstand med «Registrer første kjøp» hvis ingen kjøp
// finnes ennå. Ingen paginering i v1 (Boundaries) — hele listen hentes og
// vises uavkortet.
function beregnKjopsradPoeng(poengtransaksjoner: { kilde: string; poeng: number }[]) {
  // AR-6: alltid nøyaktig én KORT- og én TRUMF-rad per Kjop (se
  // registrer-kjop/handlinger.ts) — "ca." vises bare når Trumf-delen av
  // summen faktisk er over 0 (spec-2-5 Boundaries, samme filosofi som
  // Poengfordeling.tsx's "ca. 0 poeng"-fiks).
  const kortPoeng = poengtransaksjoner.find((rad) => rad.kilde === 'KORT')?.poeng ?? 0;
  const trumfPoeng = poengtransaksjoner.find((rad) => rad.kilde === 'TRUMF')?.poeng ?? 0;

  return { poengSum: kortPoeng + trumfPoeng, visCa: trumfPoeng > 0 };
}

export default async function KjopSide() {
  const sesjon = await krevSesjon();
  const brukerId = sesjon.user.id;

  // NFR-9/AR-8: filtrert på innlogget bruker — samme mønster som alle
  // tidligere historier.
  const kjop = await db.kjop.findMany({
    where: { brukerId },
    include: { poengtransaksjoner: true, kort: true },
    orderBy: [{ kjopsdato: 'desc' }, { createdAt: 'desc' }, { id: 'desc' }],
  });

  return (
    <main>
      <h1>Kjøp</h1>

      {kjop.length === 0 ? (
        // Boundaries: tom tilstand har sin EGEN primærknapp («Registrer
        // første kjøp») — den vanlige "Registrer kjøp"-lenken under skal
        // ikke dupliseres her.
        <div className="kjop-tom-tilstand">
          <p>Du har ikke registrert noen kjøp ennå.</p>
          <Link href="/registrer-kjop" className="knapp-primaer-innlinje">
            Registrer første kjøp
          </Link>
        </div>
      ) : (
        <>
          <Link href="/registrer-kjop" className="knapp-sekundaer">
            Registrer kjøp
          </Link>

          <ul className="kjopsrad-liste">
            {kjop.map((rad) => {
              const { poengSum, visCa } = beregnKjopsradPoeng(rad.poengtransaksjoner);

              return (
                <Kjopsrad
                  key={rad.id}
                  id={rad.id}
                  butikk={rad.butikk}
                  dato={rad.kjopsdato}
                  belopOre={rad.belopOre}
                  kortNavn={rad.kort.navn}
                  poengSum={poengSum}
                  visCa={visCa}
                />
              );
            })}
          </ul>
        </>
      )}
    </main>
  );
}
