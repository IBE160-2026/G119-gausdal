'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { authClient } from '@/app/auth-client';

// Spec-1-7 / AD-8: uendret utloggingslogikk, flyttet ut av page.tsx siden
// Meg selv må bli en Server Component (page.tsx henter BrukerProfil/
// BrukerKort via krevSesjon()+db, som bare virker server-side).
export default function LoggUtKnapp() {
  const router = useRouter();
  const [loggerUt, setLoggerUt] = useState(false);

  async function handleLoggUt() {
    setLoggerUt(true);

    try {
      const { error } = await authClient.signOut();
      if (error) {
        console.error('Logg ut feilet:', error);
      }
    } catch (error) {
      console.error('Logg ut feilet:', error);
    } finally {
      // Uansett utfall: send brukeren til /logg-inn. krevSesjon() på neste
      // side sjekker den faktiske sesjonen på nytt — knappen skal aldri bli
      // stående «venter» eller late som utlogging lyktes når den ikke gjorde
      // det.
      router.push('/logg-inn');
      router.refresh();
    }
  }

  return (
    <button type="button" onClick={handleLoggUt} disabled={loggerUt}>
      Logg ut
    </button>
  );
}
