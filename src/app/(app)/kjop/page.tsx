import Link from 'next/link';

// Story 2.4: plassholderen erstattes med en "Registrer kjøp"-lenke. Selve
// kjøpslisten (alle registrerte kjøp) er Story 2.5s ansvar — bygges ikke
// her (spec-2-4 Boundaries).
export default function KjopSide() {
  return (
    <main>
      <h1>Kjøp</h1>
      <Link href="/registrer-kjop" className="knapp-sekundaer">
        Registrer kjøp
      </Link>
    </main>
  );
}
