import Link from 'next/link';
import { formaterDato, formaterTall } from '../norsk-format';

/**
 * FR-11 / UX-DR10 / UX-DR14: delt komponent for én rad i kjøpshistorikken
 * (DESIGN.mds "Kjøpsrad" — butikk+dato i `body`/`meta`, beløp+kort i
 * `meta`, poeng til høyre). Gjenbrukt av både Kjøp-fanen
 * ((app)/kjop/page.tsx) og "Nylige kjøp" på /registrer-kjop
 * (spec-2-5 Code Map/Intent).
 *
 * Tar ferdig-utregnede props — ingen database-/domain-logikk her. Kallerne
 * (page.tsx-filene) regner `kortPoeng`/`trumfPoeng` (fra allerede lagrede
 * Poengtransaksjon-rader, AR-6: aldri en ny beregning) før props sendes
 * inn hit — selve summen og "ca."-flagget regnes HER (uendret AR-6-regel,
 * bare flyttet fra kallerne til komponenten siden begge nå trengs separat
 * til fordelingslinjen under).
 *
 * Spec-2-6: raden er nå en lenke til `/kjop/{id}` (Kjøp-detalj/redigering)
 * — Story 2.5s "ingen rad er trykkbar"-begrensning var eksplisitt scoped
 * til DEN historien ("Kjøp-detalj er Story 2.6s ansvar"). `<li
 * className="kjopsrad">` er fortsatt roten (CSS-hårfin-kant-mønsteret
 * `.kjopsrad + .kjopsrad` i tema.css er uendret) — `<Link>` pakker
 * innholdet inni.
 *
 * Rota er et <li> (ikke <div>) siden komponenten alltid rendres inne i en
 * <ul className="kjopsrad-liste"> hos kallerne — semantisk listemarkup gir
 * skjermlesere antall/posisjon for radene.
 *
 * Fordelingslinjen (Annelis forslag 2026-12-05): viser kort- og
 * Trumf-poeng separat, siden summen alene ikke sa noe om hvor mye hver
 * kilde faktisk bidro med. Alltid vist (selv ved 0 Trumf-poeng), samme
 * "aldri skjul et null"-filosofi som Poengfordeling.tsx.
 */
export type KjopsradProps = {
  id: string;
  butikk: string;
  dato: Date;
  belopOre: number;
  kortNavn: string;
  kortPoeng: number;
  trumfPoeng: number;
};

// Samme øre→kroner-retning som saldo-form.tsx/mal-form.tsx (komma som
// desimaltegn, motsatt av oppsett/tall.ts' parserKronerTilOre), men med
// formaterTall sitt tusenskille på kronedelen siden kjøpsbeløp kan være
// store nok til å trenge det (f.eks. "1 250 kr").
function formaterBelop(belopOre: number): string {
  const kroner = Math.floor(belopOre / 100);
  const oreDel = belopOre % 100;
  const kronerStreng = formaterTall(kroner);

  return oreDel === 0 ? `${kronerStreng} kr` : `${kronerStreng},${String(oreDel).padStart(2, '0')} kr`;
}

export default function Kjopsrad({ id, butikk, dato, belopOre, kortNavn, kortPoeng, trumfPoeng }: KjopsradProps) {
  // AR-6 / Story 2.5: samme "ca."-regel som før, bare flyttet hit fra
  // kallerne — sann KUN når Trumf-delen av summen faktisk er over 0.
  const visCa = trumfPoeng > 0;
  const poengSum = kortPoeng + trumfPoeng;

  return (
    <li className="kjopsrad">
      <Link href={`/kjop/${id}`} className="kjopsrad__lenke">
        <div className="kjopsrad__hovedlinje">
          <span className="kjopsrad__butikk">{butikk}</span>
          <span className="kjopsrad__poeng">
            {visCa ? `ca. ${formaterTall(poengSum)} poeng` : `${formaterTall(poengSum)} poeng`}
          </span>
        </div>
        <p className="kjopsrad__fordeling">
          {formaterTall(kortPoeng)} poeng kort
          {' + '}
          {visCa ? `ca. ${formaterTall(trumfPoeng)}` : formaterTall(trumfPoeng)} poeng Trumf
        </p>
        <p className="kjopsrad__meta">
          {formaterDato(dato)} · {formaterBelop(belopOre)} · {kortNavn}
        </p>
      </Link>
    </li>
  );
}
