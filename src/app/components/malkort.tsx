/**
 * UX-DR6: generisk mål-kort — tittel + én setning status. Brukt for
 * Poengmål (alltid), Companion Ticket og Fly Premium (begge betinget, se
 * `(app)/page.tsx`). Ikke historiens ansvar å gjøre kortet trykkbart
 * (Mål-detalj er Epic 7, se spec-1-6 Boundaries).
 */
export type MalkortProps = {
  tittel: string;
  status: string;
};

export default function Malkort({ tittel, status }: MalkortProps) {
  return (
    <article className="malkort">
      <h2 className="malkort__tittel">{tittel}</h2>
      <p className="malkort__status">{status}</p>
    </article>
  );
}
