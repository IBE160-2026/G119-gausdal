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
 * (page.tsx-filene) regner `poengSum` (kort+Trumf, fra allerede lagrede
 * Poengtransaksjon-rader, AR-6: aldri en ny beregning) og `visCa` før
 * props sendes inn hit.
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
 */
export type KjopsradProps = {
  id: string;
  butikk: string;
  dato: Date;
  belopOre: number;
  kortNavn: string;
  // Summen (kort+Trumf) for dette kjøpet.
  poengSum: number;
  // "ca." foran poengSum — bare sant når Trumf-delen av summen er over 0,
  // identisk regel som Poengfordeling.tsx's "ca. 0 poeng"-fiks fra Story
  // 2.4-reviewen (kallerne avgjør dette, se over).
  visCa: boolean;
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

export default function Kjopsrad({ id, butikk, dato, belopOre, kortNavn, poengSum, visCa }: KjopsradProps) {
  return (
    <li className="kjopsrad">
      <Link href={`/kjop/${id}`} className="kjopsrad__lenke">
        <div className="kjopsrad__hovedlinje">
          <span className="kjopsrad__butikk">{butikk}</span>
          <span className="kjopsrad__poeng">
            {visCa ? `ca. ${formaterTall(poengSum)} poeng` : `${formaterTall(poengSum)} poeng`}
          </span>
        </div>
        <p className="kjopsrad__meta">
          {formaterDato(dato)} · {formaterBelop(belopOre)} · {kortNavn}
        </p>
      </Link>
    </li>
  );
}
