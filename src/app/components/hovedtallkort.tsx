import { formaterTall } from '../norsk-format';
import Fremdriftsbar from './fremdriftsbar';

/**
 * UX-DR5 / UX-DR14: Hjems hovedtall-kort — «poeng nå» i `display`-
 * typografi, «av {poengmål} poeng» i `meta`, med `Fremdriftsbar` under.
 *
 * Spec-1-6 Boundaries: trykk på dette kortet åpner Mål-detalj i
 * EXPERIENCE.mds komponenttabell, men den skjermen er Epic 7s ansvar — ikke
 * bygget her. Kortet er derfor bevisst IKKE en knapp/lenke i denne
 * historien.
 */
export type HovedtallkortProps = {
  poengNa: number;
  poengmal: number;
  // Story 3.2 (FR-17): Trumf-poeng som venter på overføring (under neste
  // hele overføringsgrense) — `poengNa` er allerede OVERFØRT-tallet
  // (bonuspoengIDag + kortpoeng + overførte Trumf-poeng, se (app)/page.tsx).
  ventende: number;
  // Restbeløpet (i øre) bak `ventende` — Anneli ba om å se Trumf-kroner i
  // tillegg til poeng-estimatet, lettere å forstå hvor langt man er fra
  // neste 200-kroners-overføring.
  ventendeKronerOre: number;
};

export default function Hovedtallkort({
  poengNa,
  poengmal,
  ventende,
  ventendeKronerOre,
}: HovedtallkortProps) {
  // UX-DR13: skjermleser-teksten kommer fra Fremdriftsbar under (samme
  // informasjon). Tallene her er aria-hidden for å unngå at en skjermleser
  // leser opp det samme to ganger på rad.
  return (
    <section className="hovedtallkort">
      <div>
        <p className="hovedtallkort__tall" aria-hidden="true">
          {formaterTall(poengNa)}
        </p>
        <p className="hovedtallkort__meta" aria-hidden="true">
          av {formaterTall(poengmal)} poeng
        </p>
      </div>
      <Fremdriftsbar
        overfort={poengNa}
        ventende={ventende}
        mal={poengmal}
        ventendeKronerOre={ventendeKronerOre}
      />
    </section>
  );
}
