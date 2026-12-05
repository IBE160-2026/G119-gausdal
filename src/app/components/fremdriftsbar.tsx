import { formaterTall } from '../norsk-format';

/**
 * UX-DR4 / UX-DR13: gjenbrukbar fremdriftsbar — brukes på Hjem
 * (`Hovedtallkort`) og skal gjenbrukes i den fremtidige Mål-detalj-skjermen
 * (Epic 7), derfor generiske navn (`overfort`/`ventende`/`mal`) i stedet for
 * Hjem-spesifikke («poengNå»). Alltid to segmenter, selv når `ventende` er
 * `0` — se spec-1-6 Boundaries: den ventende Trumf-delen (AD-6/UX-DR4)
 * krever Sats-tabellen fra Epic 2 og er alltid `0` i denne historien, men
 * komponenten selv er allerede forward-kompatibel med at den blir > 0.
 */
export type FremdriftsbarProps = {
  overfort: number;
  ventende: number;
  mal: number;
  // Restbeløpet (i øre) bak `ventende`, i Trumf-kroner — vist som en liten
  // tilleggslinje når ventende > 0, siden poeng-estimatet alene ikke sier
  // noe om hvor langt man er fra neste 200-kroners-overføring.
  ventendeKronerOre: number;
};

// Samme øre->kroner-retning som kjopsrad.tsx's formaterBelop, men uten
// " kr"-suffiks — "Trumf-kroner" er selve enhetsordet i teksten den brukes
// i, ikke en vanlig kronebeløp-visning.
function formaterTrumfKroner(ore: number): string {
  const kroner = Math.floor(ore / 100);
  const oreDel = ore % 100;
  const kronerStreng = formaterTall(kroner);

  return oreDel === 0 ? kronerStreng : `${kronerStreng},${String(oreDel).padStart(2, '0')}`;
}

/**
 * UX-DR4: klamper de to segmentene visuelt til maks 100 % samlet, selv om
 * overfort+ventende > mal — tekst og skjermleser viser likevel de ekte,
 * uklampede tallene (se Fremdriftsbar). Ren funksjon, eksportert for test.
 */
export function beregnProsenter(overfort: number, ventende: number, mal: number) {
  const prosentOverfort = mal > 0 ? Math.min(100, (overfort / mal) * 100) : 0;
  const prosentVentendeRaw = mal > 0 ? (ventende / mal) * 100 : 0;
  const prosentVentende = Math.max(0, Math.min(100 - prosentOverfort, prosentVentendeRaw));
  return { prosentOverfort, prosentVentende };
}

export default function Fremdriftsbar({ overfort, ventende, mal, ventendeKronerOre }: FremdriftsbarProps) {
  const { prosentOverfort, prosentVentende } = beregnProsenter(overfort, ventende, mal);

  // UX-DR13: eksakt skjermleser-ordlyd fra spec-1-6 Boundaries, utvidet med
  // Trumf-kroner-klausulen (Annelis forslag 2026-12-05). Trumf-kroner-tallet
  // står RETT ETTER poeng-tallet det er regnet fra (ikke som en egen,
  // etterfølgende setning) — Anneli påpekte 2026-12-05 at en separat
  // sistnevnt klausul lett kunne misforstås som et TILLEGG til poengene, i
  // stedet for selve grunnlaget for dem.
  const skjermleserTekst =
    ventende > 0
      ? `${formaterTall(overfort)} av ${formaterTall(mal)} poeng, ${formaterTall(
          ventende,
        )} poeng (${formaterTrumfKroner(ventendeKronerOre)} Trumf-kroner) venter på overføring`
      : `${formaterTall(overfort)} av ${formaterTall(mal)} poeng`;

  return (
    <div className="fremdriftsbar">
      <div
        className="fremdriftsbar__spor"
        role="img"
        aria-label={skjermleserTekst}
      >
        <div className="fremdriftsbar__overfort" style={{ width: `${prosentOverfort}%` }} />
        {ventende > 0 && (
          <div className="fremdriftsbar__ventende" style={{ width: `${prosentVentende}%` }} />
        )}
      </div>
      <p className="fremdriftsbar__forklaring" aria-hidden="true">
        {formaterTall(overfort)} overført
        {ventende > 0 &&
          ` · ${formaterTall(ventende)} poeng (${formaterTrumfKroner(ventendeKronerOre)} Trumf-kroner) venter`}
      </p>
    </div>
  );
}
