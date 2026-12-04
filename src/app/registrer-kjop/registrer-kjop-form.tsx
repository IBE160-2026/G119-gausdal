'use client';

import { useId, useState, type FormEvent } from 'react';
import { useRouter } from 'next/navigation';
import { erTorsdag } from '../../domain/trumf';
import Poengfordeling from '../components/poengfordeling';
import { DATO_FORMAT } from './dato-format';
import { lagreKjop, type KjopPoengfordeling, type LagreKjopFeil } from './handlinger';

type KortValg = {
  id: string;
  navn: string;
};

type RegistrerKjopFormProps = {
  kort: KortValg[];
  butikker: string[];
};

// Sentinel-verdi for "Annen butikk" i <select>-en — kan ikke kollidere med
// et faktisk Butikk.navn siden de ni er faste, kjente strenger (se
// prisma/seed.ts' BUTIKK_SEED).
const ANNEN_BUTIKK_VERDI = 'annen-butikk';

// FR-12: datoen er en dato-only streng ("YYYY-MM-DD") fra <input
// type="date"> — samme UTC-midnatt-tolkning som domain/trumf.ts' egen
// kommentar og handlinger.ts' server-side validering dokumenterer.
function erTorsdagForDatoStreng(dato: string): boolean {
  if (!DATO_FORMAT.test(dato)) {
    return false;
  }
  return erTorsdag(new Date(`${dato}T00:00:00.000Z`));
}

function dagensDatoStreng(): string {
  const na = new Date();
  const ar = na.getFullYear();
  const maned = String(na.getMonth() + 1).padStart(2, '0');
  const dag = String(na.getDate()).padStart(2, '0');
  return `${ar}-${maned}-${dag}`;
}

// FR-8 / FR-12 / UX-DR12 / UX-DR15: Registrer kjøp-skjemaet. Samme
// feltfeil-mønster (aria-invalid/aria-describedby, norsk/kort/saklig
// feiltekst) og faste ".knapp-fast"-primærknapp som oppsett-flytens
// skjemaer (Story 1.4/1.5). Viser Poengfordelingen på samme side etter
// vellykket lagring i stedet for å navigere bort (spec-2-4 Code Map).
export default function RegistrerKjopForm({ kort, butikker }: RegistrerKjopFormProps) {
  const router = useRouter();

  const belopId = useId();
  const belopFeilId = useId();
  const butikkId = useId();
  const butikkFeilId = useId();
  const annenButikkId = useId();
  const kortFeilId = useId();
  const datoId = useId();
  const datoFeilId = useId();
  const trippelTrumfId = useId();
  const trippelTrumfHjelpId = useId();

  const [belopVerdi, setBelopVerdi] = useState('');
  const [butikkValg, setButikkValg] = useState<string>(butikker[0] ?? ANNEN_BUTIKK_VERDI);
  const [annenButikkTekst, setAnnenButikkTekst] = useState('');
  const [kortId, setKortId] = useState<string>(kort[0]?.id ?? '');
  const [datoVerdi, setDatoVerdi] = useState(dagensDatoStreng());
  const [trippelTrumf, setTrippelTrumf] = useState(false);
  const [feil, setFeil] = useState<LagreKjopFeil>({});
  const [venter, setVenter] = useState(false);
  const [poengfordeling, setPoengfordeling] = useState<KjopPoengfordeling | null>(null);

  const visAnnenButikkFelt = butikkValg === ANNEN_BUTIKK_VERDI;
  const datoErTorsdag = erTorsdagForDatoStreng(datoVerdi);

  function handleDatoChange(nyDato: string) {
    setDatoVerdi(nyDato);
    // FR-12: avkrysningen deaktiveres (og nullstilles) når den nye datoen
    // ikke er en torsdag — serveren re-validerer uansett, men klienten skal
    // ikke la en avkrysset boks stå igjen skjult bak en deaktivert kontroll.
    if (!erTorsdagForDatoStreng(nyDato)) {
      setTrippelTrumf(false);
    }
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFeil({});
    setVenter(true);

    const butikkNavn = visAnnenButikkFelt ? annenButikkTekst : butikkValg;

    try {
      const resultat = await lagreKjop({
        belop: belopVerdi,
        butikkNavn,
        kortId,
        dato: datoVerdi,
        trippelTrumf,
      });

      if (!resultat.ok) {
        setFeil(resultat.feil);
        setVenter(false);
        return;
      }

      setPoengfordeling(resultat.poengfordeling);
      // Boundaries: "Nylige kjøp" rendres av page.tsx (Server Component) —
      // uten denne oppdateres den ikke med det nye kjøpet før brukeren
      // navigerer bort (samme mønster som saldo-form.tsx's router.refresh()
      // etter lagring, mens brukeren blir på siden).
      router.refresh();
      setVenter(false);
    } catch {
      setFeil({ generell: 'Noe gikk feil. Prøv igjen.' });
      setVenter(false);
    }
  }

  if (poengfordeling) {
    return (
      <>
        <Poengfordeling
          kortpoeng={poengfordeling.kortpoeng}
          trumfPoeng={poengfordeling.trumfPoeng}
          trumfStottet={poengfordeling.trumfStottet}
        />
        <button
          type="button"
          className="knapp-fast"
          onClick={() => {
            // Boundaries: Hjems «poeng nå» skal inkludere det nye kjøpet —
            // router.refresh() henter serverkomponentene (inkl. Hjem) på
            // nytt, samme mønster som oppsett-flytens "Ferdig"/"Neste".
            router.push('/');
            router.refresh();
          }}
        >
          Ferdig
        </button>
      </>
    );
  }

  return (
    <form onSubmit={handleSubmit}>
      <div>
        <label htmlFor={belopId}>Beløp (kr)</label>
        <input
          id={belopId}
          name="belop"
          type="text"
          inputMode="decimal"
          value={belopVerdi}
          onChange={(event) => setBelopVerdi(event.target.value)}
          disabled={venter}
          aria-invalid={feil.belop ? true : undefined}
          aria-describedby={feil.belop ? belopFeilId : undefined}
        />
        {feil.belop && (
          <p id={belopFeilId} role="alert">
            {feil.belop}
          </p>
        )}
      </div>

      <div>
        <label htmlFor={butikkId}>Butikk</label>
        <select
          id={butikkId}
          name="butikk"
          value={butikkValg}
          onChange={(event) => setButikkValg(event.target.value)}
          disabled={venter}
          aria-invalid={feil.butikk ? true : undefined}
          aria-describedby={feil.butikk ? butikkFeilId : undefined}
        >
          {butikker.map((navn) => (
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
              disabled={venter}
              aria-invalid={feil.butikk ? true : undefined}
              aria-describedby={feil.butikk ? butikkFeilId : undefined}
            />
          </div>
        )}
        {feil.butikk && (
          <p id={butikkFeilId} role="alert">
            {feil.butikk}
          </p>
        )}
      </div>

      <fieldset>
        <legend>Kort</legend>
        {kort.length === 1 ? (
          <p>{kort[0].navn}</p>
        ) : (
          kort.map((korttype) => (
            <div key={korttype.id}>
              <label>
                <input
                  type="radio"
                  name="kort"
                  value={korttype.id}
                  checked={kortId === korttype.id}
                  onChange={() => setKortId(korttype.id)}
                  disabled={venter}
                  aria-describedby={feil.kort ? kortFeilId : undefined}
                />
                {korttype.navn}
              </label>
            </div>
          ))
        )}
        {feil.kort && (
          <p id={kortFeilId} role="alert">
            {feil.kort}
          </p>
        )}
      </fieldset>

      <div>
        <label htmlFor={datoId}>Dato</label>
        <input
          id={datoId}
          name="dato"
          type="date"
          max={dagensDatoStreng()}
          value={datoVerdi}
          onChange={(event) => handleDatoChange(event.target.value)}
          disabled={venter}
          aria-invalid={feil.dato ? true : undefined}
          aria-describedby={feil.dato ? datoFeilId : undefined}
        />
        {feil.dato && (
          <p id={datoFeilId} role="alert">
            {feil.dato}
          </p>
        )}
      </div>

      <div>
        <label htmlFor={trippelTrumfId}>
          <input
            id={trippelTrumfId}
            name="trippel-trumf"
            type="checkbox"
            checked={trippelTrumf}
            onChange={(event) => setTrippelTrumf(event.target.checked)}
            disabled={venter || !datoErTorsdag}
            aria-describedby={!datoErTorsdag ? trippelTrumfHjelpId : undefined}
          />
          Trippel-Trumf
        </label>
        {!datoErTorsdag && (
          <p id={trippelTrumfHjelpId}>Trippel-Trumf gjelder bare torsdager.</p>
        )}
      </div>

      {feil.generell && <p role="alert">{feil.generell}</p>}

      <button type="submit" className="knapp-fast" disabled={venter}>
        Lagre
      </button>
    </form>
  );
}
