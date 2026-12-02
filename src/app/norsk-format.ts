/**
 * UX-DR14: norsk tallformat for poeng på Hjem — mellomrom som tusenskille,
 * ingen desimaler. Ren funksjon (ingen database/nettverk), samme mønster
 * som `oppsett/tall.ts`/`valider-kort.ts`. Tar et `number` (ikke en
 * brukerinntastet streng som må parses) siden kallerne her alltid har et
 * tall rett fra databasen.
 */
export function formaterTall(n: number): string {
  const heltall = Math.trunc(n);
  const negativ = heltall < 0;
  const sifferStreng = Math.abs(heltall).toString();
  // Setter inn mellomrom før hver gruppe av tre sifre, sett fra høyre —
  // samme tusenskille-regel som DESIGN.md krever (`180 000`, `90 000`).
  const gruppert = sifferStreng.replace(/\B(?=(\d{3})+(?!\d))/g, ' ');

  return negativ ? `-${gruppert}` : gruppert;
}

// Spec-1-7 / FR-4: norsk langformat dato for Megs "sist oppdatert
// [dato]"-tekst (f.eks. "28. november 2026"). Ren funksjon (ingen
// database/nettverk), samme mønster som formaterTall over.
export function formaterDato(d: Date): string {
  return new Intl.DateTimeFormat('nb-NO', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    timeZone: 'Europe/Oslo',
  }).format(d);
}
