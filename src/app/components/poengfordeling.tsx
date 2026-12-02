import { formaterTall } from '../norsk-format';

/**
 * FR-16 / UX-DR9 / UX-DR14: "Stablingsrad" (DESIGN.md components) — en rad
 * per kilde (kort, Trumf) + sum. Trumf-raden har "ca." foran tallet når
 * satsen faktisk ble brukt (`trumfStottet`) OG resultatet er over 0 — et
 * kjøp som ruler ned til eksakt 0 poeng har ingen reell usikkerhet å
 * antyde med "ca.", selv om butikken er Trumf-støttet. Ellers vises et
 * eksakt "0 poeng", og forklaringen fra spec-2-4s Edge-Case Matrix
 * ("Butikk utenfor de ni") vises bare når butikken faktisk ikke er
 * støttet. Summen selv har ALDRI "ca." foran — spec-2-4s I/O-matrise viser
 * "sum 150", ikke "sum ca. 150".
 */
export type PoengfordelingProps = {
  kortpoeng: number;
  trumfPoeng: number;
  trumfStottet: boolean;
};

export default function Poengfordeling({ kortpoeng, trumfPoeng, trumfStottet }: PoengfordelingProps) {
  const sum = kortpoeng + trumfPoeng;

  return (
    <section className="poengfordeling" aria-label="Poengfordeling">
      <h2>Poengfordeling</h2>

      <div className="poengfordeling__rad">
        <span>Kort</span>
        <span>{formaterTall(kortpoeng)} poeng</span>
      </div>

      <div className="poengfordeling__rad">
        <span>Trumf</span>
        <span>
          {trumfStottet && trumfPoeng > 0
            ? `ca. ${formaterTall(trumfPoeng)} poeng`
            : `${formaterTall(trumfPoeng)} poeng`}
        </span>
      </div>

      {!trumfStottet && (
        <p className="poengfordeling__forklaring">
          Denne butikken gir ikke Trumf-poeng i appen ennå.
        </p>
      )}

      <p className="poengfordeling__sum">Sum: {formaterTall(sum)} poeng</p>
    </section>
  );
}
