import { redirect } from 'next/navigation';
import { krevSesjon } from '../../../krev-sesjon';
import { db } from '../../../db';
import RedigerKjopForm from './rediger-kjop-form';

// FR-10 (spec-2-6): dato-only yyyy-mm-dd-streng fra en Date, samme
// UTC-tolkning som registrer-kjop/kjop-validering.ts' kjopsdato-parsing —
// en dato lagret som UTC-midnatt skal forhåndsutfylles med SAMME
// kalenderdag, uten tidssone-forskyvning.
function datoTilStreng(dato: Date): string {
  const ar = dato.getUTCFullYear();
  const maned = String(dato.getUTCMonth() + 1).padStart(2, '0');
  const dag = String(dato.getUTCDate()).padStart(2, '0');
  return `${ar}-${maned}-${dag}`;
}

// FR-10 (spec-2-6): samme øre→kroner-retning som kjopsrad.tsx, men UTEN
// tusenskille-mellomrom og "kr"-suffiks — resultatet skal kunne limes rett
// inn i beløp-inputen og re-parses av parserKronerTilOre (norsk
// komma-desimal, ingen mellomrom).
function belopTilInputVerdi(belopOre: number): string {
  const kroner = Math.floor(belopOre / 100);
  const oreDel = belopOre % 100;
  return oreDel === 0 ? String(kroner) : `${kroner},${String(oreDel).padStart(2, '0')}`;
}

type KjopDetaljSideProps = {
  params: Promise<{ id: string }>;
};

// FR-10 / AR-6 / NFR-9/AR-8 (spec-2-6): `/kjop/[id]` ligger INNENFOR
// (app)-rutegruppen — `(app)/layout.tsx` har allerede kjørt
// `krevFullfortOppsett()` for alle sine barn, så denne siden trenger bare
// `krevSesjon()` (ikke en ny oppsett-sjekk). Kjøpet hentes og
// eierskapet verifiseres FØR noe vises — et kjøp som ikke finnes ELLER
// ikke tilhører innlogget bruker sender brukeren tilbake til /kjop i
// stedet for å lekke en annen brukers kjøpsdata.
export default async function KjopDetaljSide({ params }: KjopDetaljSideProps) {
  const { id } = await params;
  const sesjon = await krevSesjon();
  const brukerId = sesjon.user.id;

  const [kjop, brukerKort, butikker] = await Promise.all([
    db.kjop.findUnique({
      where: { id },
      include: { kort: true },
    }),
    db.brukerKort.findMany({ where: { brukerId }, include: { kort: true } }),
    db.butikk.findMany({ orderBy: { navn: 'asc' } }),
  ]);

  if (!kjop || kjop.brukerId !== brukerId) {
    redirect('/kjop');
  }

  // Kjøpets kort kan være et brukeren har byttet bort fra siden kjøpet ble
  // lagret (f.eks. et nytt /oppsett-gjennomløp som erstatter HELE
  // BrukerKort-settet) — uten å legge det til her ville <select>/radio-
  // listen i RedigerKjopForm ikke hatt noe valg som matcher kjøpets
  // lagrede `kortId`, og redigering av ET ANNET felt ville vært en
  // permanent blindgate (se kjop-validering.ts' `ekstraTillattKortId`).
  const brukerKortValg = brukerKort.map((bk) => ({ id: bk.kort.id, navn: bk.kort.navn }));
  const kortValg = brukerKortValg.some((k) => k.id === kjop.kortId)
    ? brukerKortValg
    : [...brukerKortValg, { id: kjop.kort.id, navn: kjop.kort.navn }];

  return (
    <main>
      <h1>Rediger kjøp</h1>
      <RedigerKjopForm
        kjopId={kjop.id}
        belop={belopTilInputVerdi(kjop.belopOre)}
        butikkNavn={kjop.butikk}
        kortId={kjop.kortId}
        dato={datoTilStreng(kjop.kjopsdato)}
        trippelTrumf={kjop.trippelTrumf}
        kort={kortValg}
        butikker={butikker.map((butikk) => butikk.navn)}
      />
    </main>
  );
}
