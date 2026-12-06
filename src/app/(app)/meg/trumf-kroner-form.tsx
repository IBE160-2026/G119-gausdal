'use client';

import { useId, useState, type FormEvent } from 'react';
import { useRouter } from 'next/navigation';
import { lagreTrumfKroner, type LagreTrumfKronerFeil } from './trumf-kroner-handlinger';

type TrumfKronerFormProps = {
  // Samme "ventende"-tall (i øre) som Hjems fremdriftsbar viser -- IKKE den
  // rå startverdien, se (app)/meg/page.tsx.
  trumfKronerOre: number;
};

// Samme norsk tallformat ved forhåndsutfylling som saldo-form.tsx (DESIGN.md:
// komma som desimal) — motsatt retning av parserKronerTilOre.
function oreTilKronerStreng(ore: number): string {
  const kroner = Math.floor(ore / 100);
  const oreDel = ore % 100;

  return oreDel === 0 ? String(kroner) : `${kroner},${String(oreDel).padStart(2, '0')}`;
}

// Annelis forslag 2026-12-06: Trumf-kroner flyttet ut av SaldoForm til sin
// egen, liten widget under "Trumf"-seksjonen på Meg -- samme feltfeil-/
// router.refresh()-mønster som SaldoForm/AmexForbrukForm/MastercardPoengForm.
// Egen Lagre-knapp, ikke delt med Bonuspoeng i dag.
export default function TrumfKronerForm({ trumfKronerOre }: TrumfKronerFormProps) {
  const router = useRouter();
  const trumfKronerId = useId();
  const trumfKronerFeilId = useId();

  const [verdi, setVerdi] = useState(oreTilKronerStreng(trumfKronerOre));
  const [feil, setFeil] = useState<LagreTrumfKronerFeil>({});
  const [venter, setVenter] = useState(false);
  const [lagret, setLagret] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFeil({});
    setLagret(false);
    setVenter(true);

    try {
      const resultat = await lagreTrumfKroner(verdi);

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
        <label htmlFor={trumfKronerId}>Trumf-kroner siden siste overføring (kr)</label>
        <input
          id={trumfKronerId}
          name="trumf-kroner"
          type="text"
          inputMode="decimal"
          value={verdi}
          onChange={(event) => setVerdi(event.target.value)}
          disabled={venter}
          aria-invalid={feil.trumfKronerOre ? true : undefined}
          aria-describedby={feil.trumfKronerOre ? trumfKronerFeilId : undefined}
        />
        {feil.trumfKronerOre && (
          <p id={trumfKronerFeilId} role="alert">
            {feil.trumfKronerOre}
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
