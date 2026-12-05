import { formaterTall } from '../norsk-format';

/**
 * FR-22 / UX-DR12 (spec-4-2): Før kjøp-skjermens ett-kort-per-kandidat —
 * samme rad-oppskrift som `Poengfordeling` (kort-rad, Trumf-rad med "ca."
 * når støttet, sum), utvidet med kortnavn-tittel og en "Anbefalt"-merkelapp
 * (DESIGN.md: «Det anbefalte kortet har accent-soft bakgrunn, aksentkant og
 * teksten «Anbefalt»», se tema.css' `.anbefalingskort--anbefalt`).
 *
 * `godtas`/`butikkNavn` gir forklaringsteksten ("Godtas i {butikk}."/
 * "Godtas ikke her.") — ren visningslogikk, selve godtas-avgjørelsen er
 * tatt av `beregn-visning.ts` FØR denne komponenten kalles.
 *
 * Review-triage (Story 4.2, patch 1): forklaringen for Trumf-raden (hvorfor
 * poeng er 0 — butikk utenfor de ni ELLER Trumf ikke koblet) kommer
 * ferdig avgjort fra `beregn-visning.ts` som `trumfForklaring` (`null` når
 * det ikke er noe å forklare) — komponenten selv regner ALDRI ut `!trumfStottet`
 * for denne teksten, bare om "ca."-prefikset skal vises.
 */
export type AnbefalingskortProps = {
  navn: string;
  butikkNavn: string;
  kortpoeng: number;
  trumfPoeng: number;
  trumfStottet: boolean;
  trumfForklaring: string | null;
  godtas: boolean;
  anbefalt: boolean;
};

export default function Anbefalingskort({
  navn,
  butikkNavn,
  kortpoeng,
  trumfPoeng,
  trumfStottet,
  trumfForklaring,
  godtas,
  anbefalt,
}: AnbefalingskortProps) {
  const sum = kortpoeng + trumfPoeng;

  return (
    <section
      className={anbefalt ? 'anbefalingskort anbefalingskort--anbefalt' : 'anbefalingskort'}
      aria-label={`${navn}, poengfordeling`}
    >
      <div className="anbefalingskort__header">
        <h2 className="anbefalingskort__tittel">{navn}</h2>
        {anbefalt && <span className="anbefalingskort__merkelapp">Anbefalt</span>}
      </div>

      <div className="anbefalingskort__rad">
        <span>Kort</span>
        <span>{formaterTall(kortpoeng)} poeng</span>
      </div>

      <div className="anbefalingskort__rad">
        <span>Trumf</span>
        <span>
          {trumfStottet && trumfPoeng > 0
            ? `ca. ${formaterTall(trumfPoeng)} poeng`
            : `${formaterTall(trumfPoeng)} poeng`}
        </span>
      </div>

      {trumfForklaring !== null && <p className="anbefalingskort__forklaring">{trumfForklaring}</p>}

      <p className="anbefalingskort__forklaring">
        {godtas ? `Godtas i ${butikkNavn}.` : 'Godtas ikke her.'}
      </p>

      <p className="anbefalingskort__sum">Sum: {formaterTall(sum)} poeng</p>
    </section>
  );
}
