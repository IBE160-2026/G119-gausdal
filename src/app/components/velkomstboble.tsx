'use client';

import { useEffect, useState } from 'react';

/**
 * Velkomstboble på Hjem (Annelis forslag 2026-12-06): en kort, nøktern
 * forklaring av hva appen er og hvor man finner ting -- for at en sensor
 * som logger inn med den DELTE testbrukeren skal få en "første
 * innlogging"-opplevelse, ikke bare møte ferdigutfylte tall uten kontekst.
 *
 * Dismiss-tilstanden lagres i `localStorage`, ikke på kontoen/databasen --
 * avgjørende siden testbrukeren er delt mellom Anneli og sensor. Lagret på
 * kontoen ville Annelis egen testing permanent fjernet bobla for sensoren
 * også; `localStorage` gir hver nettleser/maskin sin egen tilstand,
 * uavhengig av hvem som er logget inn.
 *
 * Leser `localStorage` i en `useEffect` (aldri ved første rendring) --
 * bobla starter alltid usynlig til sjekken er gjort, slik at en
 * returnerende bruker ikke ser et kort "blink" av bobla før den skjules.
 * Try/catch rundt `localStorage` siden en privat nettlesermodus eller
 * blokkert lagring kan kaste -- appen skal aldri krasje av dette, bare
 * falle tilbake til å vise bobla hver gang i så fall.
 */
const LOCALSTORAGE_NOKKEL = 'g119-velkomstboble-lukket';

export default function Velkomstboble() {
  const [vis, setVis] = useState(false);

  useEffect(() => {
    // `setTimeout(..., 0)` — samme teknikk som debounce-logikken i
    // for-kjop-form.tsx (Story 4.2) — gjør kallet asynkront i stedet for
    // en direkte `setState` synkront inni effekten selv, som
    // `react-hooks/set-state-in-effect` flagger (ingen reell, merkbar
    // forsinkelse for brukeren).
    const tidsavbrudd = setTimeout(() => {
      try {
        if (localStorage.getItem(LOCALSTORAGE_NOKKEL) !== 'true') {
          setVis(true);
        }
      } catch {
        setVis(true);
      }
    }, 0);

    return () => clearTimeout(tidsavbrudd);
  }, []);

  function lukk() {
    setVis(false);
    try {
      localStorage.setItem(LOCALSTORAGE_NOKKEL, 'true');
    } catch {
      // Ingenting å gjøre -- bobla vises da bare igjen neste gang, ikke en feil
      // brukeren trenger å vite om.
    }
  }

  if (!vis) {
    return null;
  }

  return (
    <section className="velkomstboble" aria-label="Velkommen">
      <p className="velkomstboble__tekst">
        Velkommen! Denne appen regner ut SAS EuroBonus-poeng fra Trumf og kort du
        bruker. Du er logget inn med en testbruker med oppdiktede kjøp, så tallene du
        ser er bare eksempler. Se <strong>Kjøp</strong> for historikken,{' '}
        <strong>Før kjøp</strong> for å få anbefaling om hvilket kort som gir flest
        poeng, og <strong>Meg</strong> for å endre oppsettet.
      </p>
      <button type="button" className="knapp-sekundaer" onClick={lukk}>
        Lukk
      </button>
    </section>
  );
}
