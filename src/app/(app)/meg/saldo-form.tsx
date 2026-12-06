'use client';

import { useId, useState, type FormEvent } from 'react';
import { useRouter } from 'next/navigation';
import { lagreMal, type LagreMalFeil } from '../../oppsett/mal/handlinger';

type SaldoFormProps = {
  // Sendes uendret til lagreMal() sammen med de to redigerte feltene under
  // (Boundaries: samme validering/Companion Ticket/Fly Premium-revalidering
  // som /oppsett/mal, ikke en ny, parallell valideringssti). amexForbrukOre
  // og bonuspoengSiste12Mnd er IKKE lenger redigerbare her (Annelis forslag
  // 2026-12-06: flyttet til egne AmexForbrukForm/MastercardPoengForm under
  // hver sin kort-seksjon, med egne Lagre-knapper -- en delt knapp med
  // Trumf-kroner/Bonuspoeng i dag gjorde det uklart om feltet faktisk ble
  // lagret) -- men lagreMal() krever fortsatt begge verdiene i hvert kall,
  // så de sendes uendret videre, akkurat som poengmal/harCompanionTicket/
  // harFlyPremium allerede gjør.
  poengmal: number;
  harCompanionTicket: boolean;
  harFlyPremium: boolean;
  bonuspoengIDag: number | null;
  bonuspoengSiste12Mnd: number | null;
  amexForbrukOre: number | null;
  trumfKronerOre: number | null;
};

// Samme norsk tallformat ved forhåndsutfylling som mal-form.tsx (DESIGN.md:
// komma som desimal) — motsatt retning av parserKronerTilOre i
// ../../oppsett/tall.ts. Fortsatt i bruk for Trumf-kroner (amexForbrukOre
// flyttet til amex-forbruk-form.tsx, som har sin egen kopi).
function oreTilKronerStreng(ore: number | null): string {
  if (ore === null) {
    return '';
  }

  const kroner = Math.floor(ore / 100);
  const oreDel = ore % 100;

  return oreDel === 0 ? String(kroner) : `${kroner},${String(oreDel).padStart(2, '0')}`;
}

function heltallStreng(verdi: number | null): string {
  return verdi === null ? '' : String(verdi);
}

// FR-4 / UX-DR14 / UX-DR15: Megs lettere "Oppdater saldoer"-widget (poengmål/
// Companion Ticket/Fly Premium er ikke redigerbare her, det er
// /oppsett/mals ansvar). Kaller den eksisterende lagreMal()-handlingen
// uendret, samme feltfeil-mønster (aria-invalid/aria-describedby, norsk/
// kort/saklig tekst) som mal-form.tsx. Etter lagring: router.refresh() (ikke
// navigering — brukeren blir på Meg, ulikt onboardingens "Ferdig"→Hjem), som
// også henter ny BrukerProfil.updatedAt slik at Megs "sist oppdatert
// [dato]"-tekst oppdateres.
//
// Annelis forslag 2026-12-06: Mastercard-poengene og Amex-forbruket er
// flyttet UT til hver sin egen widget (MastercardPoengForm/AmexForbrukForm,
// se (app)/meg/page.tsx) -- denne widgeten har nå bare de to feltene som
// ikke er kort-spesifikke (Bonuspoeng i dag, Trumf-kroner).
export default function SaldoForm({
  poengmal,
  harCompanionTicket,
  harFlyPremium,
  bonuspoengIDag,
  bonuspoengSiste12Mnd,
  amexForbrukOre,
  trumfKronerOre,
}: SaldoFormProps) {
  const router = useRouter();
  const bonuspoengIDagId = useId();
  const bonuspoengIDagHjelpId = useId();
  const bonuspoengIDagFeilId = useId();
  const trumfKronerId = useId();
  const trumfKronerFeilId = useId();

  const [bonuspoengIDagVerdi, setBonuspoengIDagVerdi] = useState(heltallStreng(bonuspoengIDag));
  const [trumfKronerVerdi, setTrumfKronerVerdi] = useState(oreTilKronerStreng(trumfKronerOre));
  const [feil, setFeil] = useState<LagreMalFeil>({});
  const [venter, setVenter] = useState(false);
  const [lagret, setLagret] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFeil({});
    setLagret(false);
    setVenter(true);

    try {
      const resultat = await lagreMal({
        poengmal: String(poengmal),
        harCompanionTicket,
        harFlyPremium,
        bonuspoengIDag: bonuspoengIDagVerdi,
        // Annelis forslag 2026-12-06: ingen av disse to er lenger
        // redigerbare i DETTE skjemaet (se MastercardPoengForm/
        // AmexForbrukForm), men lagreMal() krever uansett begge verdiene i
        // hvert kall -- sendes uendret videre, samme "sendes uendret"-
        // mønster som poengmal/harCompanionTicket/harFlyPremium allerede
        // bruker over.
        bonuspoengSiste12Mnd: heltallStreng(bonuspoengSiste12Mnd),
        amexForbruk: oreTilKronerStreng(amexForbrukOre),
        trumfKroner: trumfKronerVerdi,
      });

      if (!resultat.ok) {
        setFeil(resultat.feil);
        setVenter(false);
        return;
      }

      // Boundaries: bruker blir på Meg etter lagring — page.tsx henter
      // oppdatert BrukerProfil (inkl. updatedAt) på nytt. router.refresh()
      // oppdaterer selv ikke noe inni dette skjemaet, så "Lagret."-meldingen
      // under er den eneste skjermleser-tilgjengelige bekreftelsen av at
      // lagringen lyktes.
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
        <label htmlFor={bonuspoengIDagId}>Bonuspoeng i dag</label>
        <input
          id={bonuspoengIDagId}
          name="bonuspoeng-i-dag"
          type="text"
          inputMode="decimal"
          value={bonuspoengIDagVerdi}
          onChange={(event) => setBonuspoengIDagVerdi(event.target.value)}
          disabled={venter}
          aria-invalid={feil.bonuspoengIDag ? true : undefined}
          aria-describedby={
            feil.bonuspoengIDag
              ? `${bonuspoengIDagHjelpId} ${bonuspoengIDagFeilId}`
              : bonuspoengIDagHjelpId
          }
        />
        <p id={bonuspoengIDagHjelpId}>Saldoen du har akkurat nå.</p>
        {feil.bonuspoengIDag && (
          <p id={bonuspoengIDagFeilId} role="alert">
            {feil.bonuspoengIDag}
          </p>
        )}
      </div>

      <div>
        <label htmlFor={trumfKronerId}>Trumf-kroner siden siste overføring (kr)</label>
        <input
          id={trumfKronerId}
          name="trumf-kroner"
          type="text"
          inputMode="decimal"
          value={trumfKronerVerdi}
          onChange={(event) => setTrumfKronerVerdi(event.target.value)}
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

      {/* Boundaries: poengmal/harCompanionTicket/harFlyPremium sendes
          uendret, men serveren revaliderer dem likevel mot faktiske
          BrukerKort-rader (handlinger.ts) — kan i teorien feile her hvis
          brukeren fjernet kortet via /oppsett i en annen fane uten å
          oppdatere denne siden. Ingen tilhørende felt i dette skjemaet (de
          er faste), så vises som en generell feil i stedet for å forsvinne. */}
      {(feil.harCompanionTicket || feil.harFlyPremium) && (
        <p role="alert">{feil.harCompanionTicket ?? feil.harFlyPremium}</p>
      )}

      {feil.generell && <p role="alert">{feil.generell}</p>}

      <button type="submit" disabled={venter}>
        Lagre
      </button>
      {lagret && <p role="status">Lagret.</p>}
    </form>
  );
}
