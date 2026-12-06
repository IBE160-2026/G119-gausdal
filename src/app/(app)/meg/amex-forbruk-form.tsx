'use client';

import { useId, useState, type FormEvent } from 'react';
import { useRouter } from 'next/navigation';
import { lagreAmexForbruk, type LagreAmexForbrukFeil } from './amex-forbruk-handlinger';

type AmexForbrukFormProps = {
  amexForbrukOre: number | null;
};

// Samme norsk tallformat ved forhåndsutfylling som saldo-form.tsx (DESIGN.md:
// komma som desimal) — motsatt retning av parserKronerTilOre.
function oreTilKronerStreng(ore: number | null): string {
  if (ore === null) {
    return '';
  }

  const kroner = Math.floor(ore / 100);
  const oreDel = ore % 100;

  return oreDel === 0 ? String(kroner) : `${kroner},${String(oreDel).padStart(2, '0')}`;
}

// Annelis forslag 2026-12-06: Amex-forbruket flyttet ut av SaldoForm til sin
// egen, liten widget under "American Express"-seksjonen på Meg, sammen med
// CompanionTicketForm -- samme feltfeil-/router.refresh()-mønster som
// SaldoForm/CompanionTicketForm.
export default function AmexForbrukForm({ amexForbrukOre }: AmexForbrukFormProps) {
  const router = useRouter();
  const amexForbrukId = useId();
  const amexForbrukFeilId = useId();

  const [verdi, setVerdi] = useState(oreTilKronerStreng(amexForbrukOre));
  const [feil, setFeil] = useState<LagreAmexForbrukFeil>({});
  const [venter, setVenter] = useState(false);
  const [lagret, setLagret] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFeil({});
    setLagret(false);
    setVenter(true);

    try {
      const resultat = await lagreAmexForbruk(verdi);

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
        <label htmlFor={amexForbrukId}>Amex-forbruk hittil i kalenderåret (kr)</label>
        <input
          id={amexForbrukId}
          name="amex-forbruk"
          type="text"
          inputMode="decimal"
          value={verdi}
          onChange={(event) => setVerdi(event.target.value)}
          disabled={venter}
          aria-invalid={feil.amexForbrukOre ? true : undefined}
          aria-describedby={feil.amexForbrukOre ? amexForbrukFeilId : undefined}
        />
        {feil.amexForbrukOre && (
          <p id={amexForbrukFeilId} role="alert">
            {feil.amexForbrukOre}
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
