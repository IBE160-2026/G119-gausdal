'use client';

import { useEffect, useId, useState } from 'react';
import Anbefalingskort from '../../components/anbefalingskort';
import {
  beregnForKjopVisning,
  type ForKjopButikkInput,
  type ForKjopKortInput,
  type ForKjopSatser,
} from './beregn-visning';

// Samme sentinel-verdi-mønster som RegistrerKjopForm (registrer-kjop/
// registrer-kjop-form.tsx) — gjenbrukt IDENTISK (Boundaries: "ikke bygg et
// nytt butikk-'Annen butikk'-mønster").
const ANNEN_BUTIKK_VERDI = 'annen-butikk';

// Review-triage (Story 4.2, patch 4): debounce-vinduet for selve
// aria-live-TEKSTEN (ikke de visuelle anbefalingskortene, som alltid
// oppdateres instant per UX-DR7) — unngår at en skjermleserbruker som
// skriver et fritekst-butikknavn bokstav for bokstav ("K", "KI", "KIW", …)
// får hele anbefalingssetningen lest opp på nytt for hvert mellomliggende
// tastetrykk.
const ARIA_DEBOUNCE_MS = 500;

export type ForKjopFormProps = {
  kort: ForKjopKortInput[];
  butikker: ForKjopButikkInput[];
  trumfSatser: ForKjopSatser | null;
  trumfKoblet: boolean;
};

// FR-22 / UX-DR7 / UX-DR12 / UX-DR13 / UX-DR15 (spec-4-2): LIVE beregning i
// nettleseren — `beregnForKjopVisning` (ren funksjon, se beregn-visning.ts)
// kalles direkte på hvert tastetrykk/valg, ingen Server Action, ingen
// "Beregn"-knapp. Anbefalingskortene (visuelt) oppdateres synkront/instant;
// bare selve aria-live-annonseringen debounces (patch 4), se
// `annonsertTekst` under.
export default function ForKjopForm({ kort, butikker, trumfSatser, trumfKoblet }: ForKjopFormProps) {
  const belopId = useId();
  const butikkId = useId();
  const annenButikkId = useId();

  const butikkNavnListe = butikker.map((butikk) => butikk.navn);

  const [belopVerdi, setBelopVerdi] = useState('');
  const [butikkValg, setButikkValg] = useState<string>(butikkNavnListe[0] ?? ANNEN_BUTIKK_VERDI);
  const [annenButikkTekst, setAnnenButikkTekst] = useState('');

  const visAnnenButikkFelt = butikkValg === ANNEN_BUTIKK_VERDI;
  const butikkNavn = (visAnnenButikkFelt ? annenButikkTekst : butikkValg).trim();

  const visning = beregnForKjopVisning(belopVerdi, butikkNavn, kort, butikker, trumfSatser, trumfKoblet);

  const [annonsertTekst, setAnnonsertTekst] = useState(visning.skjermleserTekst);

  useEffect(() => {
    // Tom tilstand (UX-DR12) skal annonseres/vises UMIDDELBART — rendres
    // direkte fra `visning.skjermleserTekst` under (ingen setState her, se
    // `tekstForAriaRegion`), ingen debounce. Bare selve anbefalingssetningen
    // debounces, i den `else`-greina reellt dekket av returen under.
    if (visning.tomTilstand) {
      return;
    }

    const tidsavbrudd = setTimeout(() => {
      setAnnonsertTekst(visning.skjermleserTekst);
    }, ARIA_DEBOUNCE_MS);

    return () => clearTimeout(tidsavbrudd);
  }, [visning.tomTilstand, visning.skjermleserTekst]);

  // Tom tilstand vises alltid direkte (instant) — bare den debouncede
  // teksten brukes for den faktiske anbefalingssetningen.
  const tekstForAriaRegion = visning.tomTilstand ? visning.skjermleserTekst : annonsertTekst;

  return (
    <>
      <div>
        <label htmlFor={belopId}>Beløp (kr)</label>
        <input
          id={belopId}
          name="belop"
          type="text"
          inputMode="decimal"
          value={belopVerdi}
          onChange={(event) => setBelopVerdi(event.target.value)}
        />
      </div>

      <div>
        <label htmlFor={butikkId}>Butikk</label>
        <select
          id={butikkId}
          name="butikk"
          value={butikkValg}
          onChange={(event) => setButikkValg(event.target.value)}
        >
          {butikkNavnListe.map((navn) => (
            <option key={navn} value={navn}>
              {navn}
            </option>
          ))}
          <option value={ANNEN_BUTIKK_VERDI}>Annen butikk</option>
        </select>
        {visAnnenButikkFelt && (
          <div>
            <label htmlFor={annenButikkId}>Butikknavn</label>
            <input
              id={annenButikkId}
              name="annen-butikk"
              type="text"
              maxLength={100}
              value={annenButikkTekst}
              onChange={(event) => setAnnenButikkTekst(event.target.value)}
            />
          </div>
        )}
      </div>

      {/* UX-DR13: aria-live-regionen bruker den debouncede teksten (patch
          4) — tom-tilstanden går gjennom samme element (den rolige,
          ikke-alarmerende teksten, aldri debounced inn/ut av tom tilstand). */}
      <p className="for-kjop-oppsummering" aria-live="polite">
        {tekstForAriaRegion}
      </p>

      {!visning.tomTilstand &&
        visning.kort.map((kortVisning) => (
          <Anbefalingskort
            key={kortVisning.kortId}
            navn={kortVisning.navn}
            butikkNavn={visning.butikkNavnVisning}
            kortpoeng={kortVisning.kortpoeng}
            trumfPoeng={kortVisning.trumfPoeng}
            trumfStottet={kortVisning.trumfStottet}
            trumfForklaring={kortVisning.trumfForklaring}
            godtas={kortVisning.godtas}
            anbefalt={kortVisning.anbefalt}
          />
        ))}
    </>
  );
}
