import type { ReactNode } from 'react';
import { krevFullfortOppsett } from '../krev-sesjon';
import NedreNavigasjon from '../components/nedre-navigasjon';

// AR-8 / UX-DR3: beskyttet rutegruppe for Hjem, Før kjøp, Kjøp og Meg.
// Fanelinjen hører bare til denne gruppen (Oppsett og /registrer-kjop har
// ingen fanelinje, se src/app/oppsett/page.tsx og src/app/registrer-kjop/
// page.tsx — begge bruker samme krevFullfortOppsett()-sjekk direkte).
//
// Story 1.5: tetter et reelt, allerede utløsbart hull — logg-inn/page.tsx
// sender alltid rett til "/" uansett oppsett-status. En bruker som gjør
// Story 1.4s steg, lukker appen, og logger inn igjen, landet før dette på
// Hjem med poengmal/startverdiene fortsatt null.
//
// Story 2.4: BrukerProfil/poengmal-sjekken+redirect som før lå inline her
// er flyttet til krev-sesjon.ts' krevFullfortOppsett() for gjenbruk fra
// /registrer-kjop (ren refaktorering, uendret oppførsel — se
// tests/krev-sesjon.test.ts for sjekkens dekning).
export default async function AppLayout({ children }: { children: ReactNode }) {
  await krevFullfortOppsett();

  return (
    <>
      <div className="skall-innhold skall-innhold--med-navigasjon">{children}</div>
      <NedreNavigasjon />
    </>
  );
}
