'use client';

import { useId, useState, type FormEvent } from 'react';
import { authClient } from '@/app/auth-client';

type Feltfeil = {
  naVarende?: string;
  nytt?: string;
  bekreft?: string;
  generell?: string;
};

// Spec-1-8 / FR-1: samme feilkode-til-feltfeil-mønster som tolkFeil() i
// opprett-konto/page.tsx. INVALID_PASSWORD her betyr "feil nåværende
// passord" (Better Auths changePassword-endepunkt), ikke "skriv et
// passord" som ved opprettelse.
function tolkFeil(kode: string | undefined): Feltfeil {
  switch (kode) {
    case 'INVALID_PASSWORD':
      return { naVarende: 'Feil nåværende passord.' };
    case 'PASSWORD_TOO_SHORT':
      return { nytt: 'Det nye passordet er for kort.' };
    case 'PASSWORD_TOO_LONG':
      return { nytt: 'Det nye passordet er for langt.' };
    default:
      return { generell: 'Noe gikk feil. Prøv igjen.' };
  }
}

// Spec-1-8: Better Auths innebygde changePassword-endepunkt tar bare ett
// newPassword-felt — "er de to nye like"-sjekken skjer derfor her i
// komponenten, før kallet, ikke server-side. revokeOtherSessions: true —
// logger ut alle ANDRE innloggede enheter (vanlig sikkerhetspraksis ved
// passordbytte), men selve denne sesjonen forblir innlogget (AC): Better
// Auth oppretter en ny sesjon for det pågående kallet og setter en ny
// sesjonscookie i samme svar (bekreftet i update-user.mjs), så nettleseren
// tar den i bruk automatisk.
export default function ByttPassordForm() {
  const naVarendeId = useId();
  const nyttId = useId();
  const bekreftId = useId();
  const [naVarende, setNaVarende] = useState('');
  const [nytt, setNytt] = useState('');
  const [bekreft, setBekreft] = useState('');
  const [feil, setFeil] = useState<Feltfeil>({});
  const [venter, setVenter] = useState(false);
  const [byttet, setByttet] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFeil({});
    setByttet(false);

    if (nytt !== bekreft) {
      setFeil({ bekreft: 'De to nye passordene er ikke like.' });
      return;
    }

    setVenter(true);

    try {
      const { error } = await authClient.changePassword({
        currentPassword: naVarende,
        newPassword: nytt,
        revokeOtherSessions: true,
      });

      if (error) {
        setFeil(tolkFeil(error.code));
        setVenter(false);
        return;
      }

      setNaVarende('');
      setNytt('');
      setBekreft('');
      setByttet(true);
      setVenter(false);
    } catch {
      setFeil({ generell: 'Noe gikk feil. Prøv igjen.' });
      setVenter(false);
    }
  }

  return (
    <form onSubmit={handleSubmit}>
      <div>
        <label htmlFor={naVarendeId}>Nåværende passord</label>
        <input
          id={naVarendeId}
          name="navarende-passord"
          type="password"
          autoComplete="current-password"
          required
          value={naVarende}
          onChange={(event) => setNaVarende(event.target.value)}
          disabled={venter}
          aria-invalid={feil.naVarende ? true : undefined}
          aria-describedby={feil.naVarende ? `${naVarendeId}-feil` : undefined}
        />
        {feil.naVarende && (
          <p id={`${naVarendeId}-feil`} role="alert">
            {feil.naVarende}
          </p>
        )}
      </div>

      <div>
        <label htmlFor={nyttId}>Nytt passord</label>
        <input
          id={nyttId}
          name="nytt-passord"
          type="password"
          autoComplete="new-password"
          required
          value={nytt}
          onChange={(event) => setNytt(event.target.value)}
          disabled={venter}
          aria-invalid={feil.nytt ? true : undefined}
          aria-describedby={feil.nytt ? `${nyttId}-feil` : undefined}
        />
        {feil.nytt && (
          <p id={`${nyttId}-feil`} role="alert">
            {feil.nytt}
          </p>
        )}
      </div>

      <div>
        <label htmlFor={bekreftId}>Bekreft nytt passord</label>
        <input
          id={bekreftId}
          name="bekreft-passord"
          type="password"
          autoComplete="new-password"
          required
          value={bekreft}
          onChange={(event) => setBekreft(event.target.value)}
          disabled={venter}
          aria-invalid={feil.bekreft ? true : undefined}
          aria-describedby={feil.bekreft ? `${bekreftId}-feil` : undefined}
        />
        {feil.bekreft && (
          <p id={`${bekreftId}-feil`} role="alert">
            {feil.bekreft}
          </p>
        )}
      </div>

      {feil.generell && <p role="alert">{feil.generell}</p>}

      <button type="submit" disabled={venter}>
        Bytt passord
      </button>
      {byttet && <p role="status">Passord byttet.</p>}
    </form>
  );
}
