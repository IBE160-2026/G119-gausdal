/**
 * AR-8: delt hjelpefunksjon for server-side sesjonssjekk. Brukes av
 * `(app)/layout.tsx` (Hjem, Før kjøp, Kjøp, Meg) og `oppsett/page.tsx` —
 * de to stedene som ellers ville dupliserte samme sjekk. Next.js 16 har
 * erstattet `middleware.ts` med `proxy.ts`, men denne historien bruker
 * ikke middleware/proxy til sesjonssjekk — dette er eneste beskyttelse.
 */
import { headers } from 'next/headers';
import { redirect } from 'next/navigation';
import { auth } from './auth';
import { db } from './db';

export async function krevSesjon() {
  let sesjon: Awaited<ReturnType<typeof auth.api.getSession>>;

  try {
    sesjon = await auth.api.getSession({ headers: await headers() });
  } catch {
    // Fail closed: en feil under sesjonssjekken skal aldri vise beskyttet
    // innhold eller Next sin generiske feilside — behandles som «ingen
    // sesjon».
    redirect('/logg-inn');
  }

  if (!sesjon) {
    redirect('/logg-inn');
  }

  return sesjon;
}

/**
 * Story 2.4 (AR-8): samme BrukerProfil/poengmal-sjekk+redirect som
 * `(app)/layout.tsx` brukte inline fra Story 1.5 — flyttet hit slik at
 * `/registrer-kjop` (en frittstående rute UTENFOR (app)-rutegruppen, se
 * spec-2-4 Intent) kan kreve fullført oppsett uten å duplisere sjekken.
 * `(app)/layout.tsx` bruker nå denne også (ren refaktorering, uendret
 * oppførsel).
 */
export async function krevFullfortOppsett() {
  const sesjon = await krevSesjon();

  let brukerProfil: Awaited<ReturnType<typeof db.brukerProfil.findUnique>>;
  try {
    brukerProfil = await db.brukerProfil.findUnique({
      where: { brukerId: sesjon.user.id },
    });
  } catch {
    // Fail closed, samme filosofi som krevSesjon(): en forbigående DB-feil
    // her skal aldri rendre beskyttet innhold — /oppsett er et trygt,
    // idempotent fallback (ny lagring der er en vanlig upsert).
    redirect('/oppsett');
  }

  if (!brukerProfil) {
    redirect('/oppsett');
  }

  if (brukerProfil.poengmal === null) {
    redirect('/oppsett/mal');
  }

  return sesjon;
}
