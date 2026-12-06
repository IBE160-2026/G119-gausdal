'use client';

import { useId, useState, type FormEvent } from 'react';
import { useRouter } from 'next/navigation';
import {
  lagreCompanionTicketUtlopsdato,
  type LagreCompanionTicketUtlopsdatoFeil,
} from './companion-ticket-handlinger';

type CompanionTicketFormProps = {
  // yyyy-mm-dd, eller '' hvis ingen dato er satt ennå.
  utlopsdato: string;
};

// FR-19 (Annelis forslag 2026-12-06): lar brukeren sette/fjerne Companion
// Ticket-utløpsdatoen fra Meg, slik at Hjem kan vise den (se (app)/page.tsx).
// Samme feltfeil-/router.refresh()-mønster som SaldoForm/ByttPassordForm.
export default function CompanionTicketForm({ utlopsdato }: CompanionTicketFormProps) {
  const router = useRouter();
  const utlopsdatoId = useId();
  const feilId = useId();

  const [verdi, setVerdi] = useState(utlopsdato);
  const [feil, setFeil] = useState<LagreCompanionTicketUtlopsdatoFeil>({});
  const [venter, setVenter] = useState(false);
  const [lagret, setLagret] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFeil({});
    setLagret(false);
    setVenter(true);

    try {
      const resultat = await lagreCompanionTicketUtlopsdato(verdi);

      if (!resultat.ok) {
        setFeil(resultat.feil);
        setVenter(false);
        return;
      }

      // Boundaries: bruker blir på Meg etter lagring, samme mønster som
      // SaldoForm — router.refresh() henter oppdatert BrukerProfil (og
      // dermed Hjems fremtidige visning av datoen) på nytt.
      router.refresh();
      setLagret(true);
      setVenter(false);
    } catch {
      setFeil({ generell: 'Noe gikk feil. Prøv igjen.' });
      setVenter(false);
    }
  }

  return (
    <form onSubmit={handleSubmit}>
      <div>
        <label htmlFor={utlopsdatoId}>Companion Ticket utløpsdato</label>
        <input
          id={utlopsdatoId}
          name="companion-ticket-utlopsdato"
          type="date"
          value={verdi}
          onChange={(event) => setVerdi(event.target.value)}
          disabled={venter}
          aria-invalid={feil.utlopsdato ? true : undefined}
          aria-describedby={feil.utlopsdato ? feilId : undefined}
        />
        {feil.utlopsdato && (
          <p id={feilId} role="alert">
            {feil.utlopsdato}
          </p>
        )}
      </div>

      {feil.generell && <p role="alert">{feil.generell}</p>}

      <button type="submit" disabled={venter}>
        Lagre
      </button>
      {lagret && <p role="status">Lagret.</p>}
    </form>
  );
}
