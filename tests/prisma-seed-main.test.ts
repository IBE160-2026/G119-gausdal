import { describe, expect, it } from 'vitest';
import { spawnSync } from 'node:child_process';
import path from 'node:path';

// Story 2.1-review: regresjonstest for `erHovedmodul`-vakten i prisma/seed.ts
// («kjør seed-kjeden bare når filen kjøres direkte som skript»). Testen
// bevisst BRYTER den sanne grenen hvis vakten slutter å fungere: hvis
// `erHovedmodul` en dag alltid blir `false` (eller `if`-blokken fjernes uten
// at noe kaller kjeden), ville dette skriptet avslutte med kode 0 og uten
// feilmelding — stille, usynlig regresjon som ville deaktivert HELE appens
// bootstrap-seeding (testbruker, Kort, Sats, Butikk) uten noe varsel noe
// sted. Testen spawner `tsx prisma/seed.ts` som egen prosess (ikke import —
// `erHovedmodul` sjekker nettopp `process.argv[1]`, som bare er satt riktig
// når filen faktisk køres som skript) med en DATABASE_URL som garantert ikke
// kan nås (port 1 på localhost), slik at vi beviser at skriptet FAKTISK
// prøver et databasekall (og feiler på det) — uten å trenge en ekte database
// (samme AD-11-begrensning som resten av testene: ingen nøkler/nettverk).
describe('prisma/seed.ts hovedkjeden (erHovedmodul-vakten)', () => {
  it('kjører seed-kjeden og feiler synlig når databasen ikke kan nås', () => {
    const resultat = spawnSync(
      'npx',
      ['tsx', path.join(__dirname, '..', 'prisma', 'seed.ts')],
      {
        cwd: path.join(__dirname, '..'),
        encoding: 'utf-8',
        timeout: 20_000,
        env: {
          ...process.env,
          // Port 1 er reservert og har ingen lytter — ECONNREFUSED kommer
          // raskt, uten DNS-oppslag eller lang timeout.
          DATABASE_URL: 'postgresql://invalid:invalid@127.0.0.1:1/invalid',
          BETTER_AUTH_SECRET: 'dummy-hemmelighet-for-test-minst-32-tegn-lang',
        },
      },
    );

    // Beviser at den sanne grenen av `if (erHovedmodul)` faktisk kjørte: et
    // vellykket (stille) exit 0 her ville bety at vakten hoppet over hele
    // kjeden.
    expect(resultat.status).not.toBe(0);
    expect(resultat.stderr).toContain('Seed feilet');
    expect(resultat.stderr).toMatch(/P1001|reach database|ECONNREFUSED/i);
  });
});
