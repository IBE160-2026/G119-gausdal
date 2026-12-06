/**
 * UX-DR6: generisk mål-kort — tittel + én setning status. Brukt for
 * Poengmål (alltid), Companion Ticket og Fly Premium (begge betinget, se
 * `(app)/page.tsx`). Ikke historiens ansvar å gjøre kortet trykkbart
 * (Mål-detalj er Epic 7, se spec-1-6 Boundaries).
 *
 * Annelis forslag 2026-12-06: valgfri, enkel ett-segments progresjonsbar
 * (ulikt Trumfs tosegment-`Fremdriftsbar` i `fremdriftsbar.tsx`, som har en
 * egen "ventende"-del) — brukes av Companion Ticket/Fly Premium-kortene for
 * å vise fremgang mot neste grense/nivå visuelt, ikke bare i statustekst.
 */
export type MalkortFremgang = {
  // 0-100, allerede klampet av kalleren (samme ansvarsfordeling som
  // Fremdriftsbars beregnProsenter — domenelaget gir grensene, siden
  // regner ut prosenten).
  prosent: number;
  skjermleserTekst: string;
};

export type MalkortProps = {
  tittel: string;
  status: string;
  fremgang?: MalkortFremgang;
};

export default function Malkort({ tittel, status, fremgang }: MalkortProps) {
  return (
    <article className="malkort">
      <h2 className="malkort__tittel">{tittel}</h2>
      <p className="malkort__status">{status}</p>
      {fremgang && (
        <div className="malkort__fremdriftsbar" role="img" aria-label={fremgang.skjermleserTekst}>
          <div className="malkort__fremdriftsbar-fylt" style={{ width: `${fremgang.prosent}%` }} />
        </div>
      )}
    </article>
  );
}
