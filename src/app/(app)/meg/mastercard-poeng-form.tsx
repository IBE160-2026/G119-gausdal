'use client';

import { useId, useState, type FormEvent } from 'react';
import { useRouter } from 'next/navigation';
import { lagreMastercardPoeng, type LagreMastercardPoengFeil } from './mastercard-poeng-handlinger';

type MastercardPoengFormProps = {
  bonuspoengSiste12Mnd: number | null;
};

function heltallStreng(verdi: number | null): string {
  return verdi === null ? '' : String(verdi);
}

// Annelis forslag 2026-12-06: Mastercard-poengene flyttet ut av SaldoForm til
// sin egen, liten widget under "Mastercard Premium"-seksjonen på Meg --
// samme feltfeil-/router.refresh()-mønster som SaldoForm/AmexForbrukForm.
// Egen Lagre-knapp, ikke delt med Trumf-kroner/Bonuspoeng i dag -- det var
// nettopp uklarheten Anneli pekte på med den forrige, delte knappen.
export default function MastercardPoengForm({ bonuspoengSiste12Mnd }: MastercardPoengFormProps) {
  const router = useRouter();
  const bonuspoengSiste12MndId = useId();
  const bonuspoengSiste12MndHjelpId = useId();
  const bonuspoengSiste12MndFeilId = useId();

  const [verdi, setVerdi] = useState(heltallStreng(bonuspoengSiste12Mnd));
  const [feil, setFeil] = useState<LagreMastercardPoengFeil>({});
  const [venter, setVenter] = useState(false);
  const [lagret, setLagret] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFeil({});
    setLagret(false);
    setVenter(true);

    try {
      const resultat = await lagreMastercardPoeng(verdi);

      if (!resultat.ok) {
        setFeil(resultat.feil);
        setVenter(false);
        return;
      }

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
        <label htmlFor={bonuspoengSiste12MndId}>Poeng opptjent siste 12 måneder</label>
        <input
          id={bonuspoengSiste12MndId}
          name="bonuspoeng-siste-12-mnd"
          type="text"
          inputMode="decimal"
          value={verdi}
          onChange={(event) => setVerdi(event.target.value)}
          disabled={venter}
          aria-invalid={feil.bonuspoengSiste12Mnd ? true : undefined}
          aria-describedby={
            feil.bonuspoengSiste12Mnd
              ? `${bonuspoengSiste12MndHjelpId} ${bonuspoengSiste12MndFeilId}`
              : bonuspoengSiste12MndHjelpId
          }
        />
        <p id={bonuspoengSiste12MndHjelpId}>
          Poeng du har tjent de siste 12 månedene, også de du har brukt. Brukes til Fly Premium.
        </p>
        {feil.bonuspoengSiste12Mnd && (
          <p id={bonuspoengSiste12MndFeilId} role="alert">
            {feil.bonuspoengSiste12Mnd}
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
