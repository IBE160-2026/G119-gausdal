import { krevFullfortOppsett } from '../krev-sesjon';
import { db } from '../db';
import RegistrerKjopForm from './registrer-kjop-form';

// FR-8 / UX-DR3: frittstående rute UTENFOR (app)-rutegruppen, fast
// primærknapp i stedet for fanelinjen (samme mønster som
// src/app/oppsett/page.tsx) — nådd via "Registrer kjøp"-knapper på Hjem
// og Kjøp. krevFullfortOppsett() (src/app/krev-sesjon.ts) er den samme
// sjekken (app)/layout.tsx bruker, flyttet dit for gjenbruk siden denne
// siden ikke ligger under den rutegruppen.
export default async function RegistrerKjopSide() {
  const sesjon = await krevFullfortOppsett();
  const brukerId = sesjon.user.id;

  const [brukerKort, butikker] = await Promise.all([
    db.brukerKort.findMany({ where: { brukerId }, include: { kort: true } }),
    db.butikk.findMany({ orderBy: { navn: 'asc' } }),
  ]);

  return (
    <main className="skall-innhold skall-innhold--med-knapp-fast">
      <h1>Registrer kjøp</h1>
      <RegistrerKjopForm
        kort={brukerKort.map((bk) => ({ id: bk.kort.id, navn: bk.kort.navn }))}
        butikker={butikker.map((butikk) => butikk.navn)}
      />
    </main>
  );
}
