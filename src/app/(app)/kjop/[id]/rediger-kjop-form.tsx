'use client';

import { useId, useRef, useState, type FormEvent } from 'react';
import { useRouter } from 'next/navigation';
import { erTorsdag } from '../../../../domain/trumf';
import Bekreftelsesark from '../../../components/bekreftelsesark';
import { DATO_FORMAT } from '../../../registrer-kjop/dato-format';
import { redigerKjop, slettKjop, type RedigerKjopFeil } from './handlinger';

type KortValg = {
  id: string;
  navn: string;
};

type RedigerKjopFormProps = {
  kjopId: string;
  // Kjøpets nåværende verdier — brukt til å forhåndsutfylle skjemaet
  // (spec-2-6, ulikt RegistrerKjopForm som alltid starter tomt/på dagens
  // dato).
  belop: string;
  butikkNavn: string;
  kortId: string;
  dato: string;
  trippelTrumf: boolean;
  kort: KortValg[];
  butikker: string[];
};

// Samme sentinel-verdi som registrer-kjop-form.tsx — kan ikke kollidere med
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

// FR-10 / AR-6 / NFR-9/AR-8 (spec-2-6): redigeringsskjemaet for et enkelt
// kjøp — samme feltmønster/aria-mønster som RegistrerKjopForm
// (registrer-kjop/registrer-kjop-form.tsx), men forhåndsutfylt med
// kjøpets nåværende verdier og med `.knapp-primaer-innlinje` i stedet for
// `.knapp-fast` (denne siden ligger inni (app)-rutegruppen, som alltid
// har fanelinjen fast nederst — se tema.css' kommentar ved
// .knapp-primaer-innlinje). "Slett kjøp" viser et Bekreftelsesark
// (styrt av lokal useState) før slettKjop() faktisk kalles.
export default function RedigerKjopForm({
  kjopId,
  belop,
  butikkNavn,
  kortId,
  dato,
  trippelTrumf,
  kort,
  butikker,
}: RedigerKjopFormProps) {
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

  // Kjøpets lagrede butikknavn kan være en av de ni faste eller en fritekst
  // ("Annen butikk") — matchet case-INSENSITIVT siden en gammel fritekst
  // tilfeldigvis kan ha et annet caset enn listen (f.eks. "kiwi" lagret fra
  // før, mens listen har "KIWI"). Bruker den KANONISKE strengen fra
  // butikker-lista (ikke kjøpets rå lagrede streng) som forhåndsutfylt
  // <select>-verdi når den finnes, slik at riktig valg vises fra start i
  // stedet for å feilaktig falle til "Annen butikk".
  const kanoniskButikkNavn = butikker.find((b) => b.toLowerCase() === butikkNavn.toLowerCase());

  const [belopVerdi, setBelopVerdi] = useState(belop);
  const [butikkValg, setButikkValg] = useState<string>(kanoniskButikkNavn ?? ANNEN_BUTIKK_VERDI);
  const [annenButikkTekst, setAnnenButikkTekst] = useState(kanoniskButikkNavn ? '' : butikkNavn);
  const [valgtKortId, setValgtKortId] = useState<string>(kortId);
  const [datoVerdi, setDatoVerdi] = useState(dato);
  const [trippelTrumfVerdi, setTrippelTrumfVerdi] = useState(trippelTrumf);
  const [feil, setFeil] = useState<RedigerKjopFeil>({});
  const [venter, setVenter] = useState(false);

  const [visBekreftelse, setVisBekreftelse] = useState(false);
  const [sletterVenter, setSletterVenter] = useState(false);
  const [slettFeil, setSlettFeil] = useState('');
  const slettKnappRef = useRef<HTMLButtonElement>(null);

  const visAnnenButikkFelt = butikkValg === ANNEN_BUTIKK_VERDI;
  const datoErTorsdag = erTorsdagForDatoStreng(datoVerdi);
  // Patch 3: Lagre og Slett er gjensidig utelukkende — uten dette kunne
  // brukeren trigget begge handlingene samtidig (race mellom redigerKjop og
  // slettKjop på samme kjøp).
  const noenAksjonVenter = venter || sletterVenter;

  function handleDatoChange(nyDato: string) {
    setDatoVerdi(nyDato);
    // FR-12: avkrysningen deaktiveres (og nullstilles) når den nye datoen
    // ikke er en torsdag — serveren re-validerer uansett, men klienten skal
    // ikke la en avkrysset boks stå igjen skjult bak en deaktivert kontroll.
    if (!erTorsdagForDatoStreng(nyDato)) {
      setTrippelTrumfVerdi(false);
    }
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFeil({});
    setVenter(true);

    const valgtButikkNavn = visAnnenButikkFelt ? annenButikkTekst : butikkValg;

    try {
      const resultat = await redigerKjop(kjopId, {
        belop: belopVerdi,
        butikkNavn: valgtButikkNavn,
        kortId: valgtKortId,
        dato: datoVerdi,
        trippelTrumf: trippelTrumfVerdi,
      });

      if (!resultat.ok) {
        setFeil(resultat.feil);
        setVenter(false);
        return;
      }

      // Boundaries (spec-2-6, "Always"): "Etter vellykket redigering ELLER
      // sletting: tilbake til /kjop" — samme router.push+refresh-mønster
      // som handleSlett, IKKE en egen bekreftelsesskjerm på denne siden.
      router.push('/kjop');
      router.refresh();
    } catch {
      setFeil({ generell: 'Noe gikk feil. Prøv igjen.' });
      setVenter(false);
    }
  }

  async function handleSlett() {
    setSletterVenter(true);
    setSlettFeil('');

    try {
      const resultat = await slettKjop(kjopId);

      if (!resultat.ok) {
        setSlettFeil(resultat.feil.generell);
        setSletterVenter(false);
        return;
      }

      // Boundaries: tilbake til /kjop (listen) etter vellykket sletting,
      // slik at de nye tallene er synlige der og på Hjem.
      router.push('/kjop');
      router.refresh();
    } catch {
      setSlettFeil('Noe gikk feil. Prøv igjen.');
      setSletterVenter(false);
    }
  }

  return (
    <>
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
            disabled={noenAksjonVenter}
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
            disabled={noenAksjonVenter}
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
                disabled={noenAksjonVenter}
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
                    checked={valgtKortId === korttype.id}
                    onChange={() => setValgtKortId(korttype.id)}
                    disabled={noenAksjonVenter}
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
            disabled={noenAksjonVenter}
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
              checked={trippelTrumfVerdi}
              onChange={(event) => setTrippelTrumfVerdi(event.target.checked)}
              disabled={noenAksjonVenter || !datoErTorsdag}
              aria-describedby={!datoErTorsdag ? trippelTrumfHjelpId : undefined}
            />
            Trippel-Trumf
          </label>
          {!datoErTorsdag && (
            <p id={trippelTrumfHjelpId}>Trippel-Trumf gjelder bare torsdager.</p>
          )}
        </div>

        {feil.generell && <p role="alert">{feil.generell}</p>}

        <button type="submit" className="knapp-primaer-innlinje" disabled={noenAksjonVenter}>
          Lagre
        </button>
      </form>

      <section>
        <button
          ref={slettKnappRef}
          type="button"
          className="knapp-sekundaer"
          onClick={() => setVisBekreftelse(true)}
          disabled={noenAksjonVenter}
        >
          Slett kjøp
        </button>

        {slettFeil && <p role="alert">{slettFeil}</p>}

        {visBekreftelse && (
          <Bekreftelsesark
            tittel="Slett kjøp?"
            melding="Dette kan ikke angres."
            bekreftLabel="Slett"
            avbrytLabel="Avbryt"
            venter={noenAksjonVenter}
            onBekreft={handleSlett}
            onAvbryt={() => {
              setVisBekreftelse(false);
              // Patch 5: flytt fokus tilbake til utløseren ved lukking —
              // knappen fjernes aldri fra DOM-en (bare Bekreftelsesark
              // under den toggles), så .focus() virker synkront her.
              slettKnappRef.current?.focus();
            }}
          />
        )}
      </section>
    </>
  );
}
