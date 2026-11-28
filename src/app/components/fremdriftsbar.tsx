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
};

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

export default function Fremdriftsbar({ overfort, ventende, mal }: FremdriftsbarProps) {
  const { prosentOverfort, prosentVentende } = beregnProsenter(overfort, ventende, mal);

  // UX-DR13: eksakt skjermleser-ordlyd fra spec-1-6 Boundaries. Klausulen om
  // ventende poeng legges bare til når ventende > 0 (ikke mulig i denne
  // historien, men skrevet forward-kompatibelt for Epic 2/3).
  const skjermleserTekst =
    ventende > 0
      ? `${formaterTall(overfort)} av ${formaterTall(mal)} poeng, ${formaterTall(
          ventende,
        )} venter på overføring`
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
        {ventende > 0 && ` · ${formaterTall(ventende)} venter`}
      </p>
    </div>
  );
}
