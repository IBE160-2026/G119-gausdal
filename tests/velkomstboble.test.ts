import { createElement } from 'react';
import { describe, expect, it } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import Velkomstboble from '../src/app/components/velkomstboble';

// Hjem-velkomstboble (2026-12-06): `useEffect` kjører aldri under
// `renderToStaticMarkup` (samme kjente begrensning som debounce-logikken i
// Story 4.2, se deferred-work.md), så selve localStorage-sjekken/"Lukk"-
// klikket kan ikke testes her -- krever en ekte nettleser. Denne testen
// beviser i stedet SELVE poenget med å styre synlighet via `useEffect`
// (ikke ved første rendring): SSR-utfallet er ALLTID tomt, slik at en
// returnerende bruker aldri ser et kort "blink" av bobla før den skjules.
describe('Velkomstboble (hydrerings-sikker initial-tilstand)', () => {
  it('rendrer ingenting ved første (SSR-)rendring, uansett localStorage-tilstand', () => {
    // Kalt via createElement (ikke som en ren funksjon) siden komponenten
    // bruker useState/useEffect -- samme mønster som
    // tests/bekreftelsesark.test.ts etablerte for hook-bruk i denne
    // test-stilen.
    const html = renderToStaticMarkup(createElement(Velkomstboble));

    expect(html).toBe('');
  });
});
