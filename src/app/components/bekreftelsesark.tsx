'use client';

import { useEffect, useId, useRef } from 'react';

/**
 * UX-DR10 (spec-2-6): generisk, gjenbrukbar bekreftelsesblokk for
 * destruktive handlinger (først brukt for "Slett kjøp",
 * `(app)/kjop/[id]/rediger-kjop-form.tsx`). DESIGN.mds "bunnark" for
 * sletting, forenklet til en enkel innebygd blokk — IKKE et ekte
 * bunnark-overlegg (sveip-ned, backdrop, fokus-felle), samme
 * forenklingsnivå som Story 2.4 gjorde for butikk-/kortvalg (spec-2-6
 * Boundaries).
 *
 * Skjult til kalleren selv viser den (lokal `useState` i kalleren, f.eks.
 * "Slett kjøp"-knappen). Flytter fokus INN i blokken ved åpning (enkel
 * `useEffect`, ikke en fokus-felle — Tab kan fortsatt forlate den) slik at
 * skjermlesere faktisk oppdager den; kalleren har selv ansvar for å flytte
 * fokus TILBAKE til utløseren når `onAvbryt` kalles (se
 * rediger-kjop-form.tsx).
 */
export type BekreftelsesarkProps = {
  tittel: string;
  melding: string;
  bekreftLabel?: string;
  avbrytLabel?: string;
  onBekreft: () => void;
  onAvbryt: () => void;
  // Deaktiverer begge knappene mens den bekreftede handlingen pågår —
  // samme `venter`-mønster som skjemaenes egen lagre-knapp.
  venter?: boolean;
};

export default function Bekreftelsesark({
  tittel,
  melding,
  bekreftLabel = 'Slett',
  avbrytLabel = 'Avbryt',
  onBekreft,
  onAvbryt,
  venter = false,
}: BekreftelsesarkProps) {
  const meldingId = useId();
  const rotRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    rotRef.current?.focus();
  }, []);

  return (
    <div
      ref={rotRef}
      className="bekreftelsesark"
      role="alertdialog"
      aria-label={tittel}
      aria-describedby={meldingId}
      tabIndex={-1}
    >
      <p className="bekreftelsesark__tittel">{tittel}</p>
      <p id={meldingId} className="bekreftelsesark__melding">
        {melding}
      </p>
      <div className="bekreftelsesark__knapper">
        <button type="button" className="knapp-sekundaer" onClick={onAvbryt} disabled={venter}>
          {avbrytLabel}
        </button>
        <button type="button" className="knapp-fare" onClick={onBekreft} disabled={venter}>
          {bekreftLabel}
        </button>
      </div>
    </div>
  );
}
