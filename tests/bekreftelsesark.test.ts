import { describe, expect, it, vi } from 'vitest';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import Bekreftelsesark, { type BekreftelsesarkProps } from '../src/app/components/bekreftelsesark';

// Spec-2-6 (UX-DR10): Bekreftelsesark bruker nå useId/useRef/useEffect
// (Patch 5-fokushåndtering) — den kan derfor IKKE lenger kalles direkte som
// en ren funksjon (slik tests/kjopsrad.test.ts gjør for hook-frie
// komponenter); hooks krever en aktiv React-dispatcher, som bare finnes
// når React selv invokerer komponentfunksjonen under en render. Derfor
// bygges et ekte element med `createElement` og rendres med
// `renderToStaticMarkup`, samme mønster som page.tsx-testene bruker for
// klientskjemaer. Klikk-oppførselen (onBekreft/onAvbryt faktisk kalt,
// fokus faktisk flyttet av useEffect) kan fortsatt ikke testes via
// renderToStaticMarkup (ingen DOM/effects der) — denne testen dekker
// markup/innhold/props-styrt synlighet og de statiske a11y-attributtene.
function render(props: BekreftelsesarkProps): string {
  return renderToStaticMarkup(createElement(Bekreftelsesark, props));
}

describe('Bekreftelsesark (spec-2-6: UX-DR10)', () => {
  it('viser tittel, melding og begge knappene med riktige labels', () => {
    const html = render({
      tittel: 'Slett kjøp?',
      melding: 'Dette kan ikke angres.',
      bekreftLabel: 'Slett',
      avbrytLabel: 'Avbryt',
      onBekreft: vi.fn(),
      onAvbryt: vi.fn(),
    });

    expect(html).toContain('Slett kjøp?');
    expect(html).toContain('Dette kan ikke angres.');
    expect(html).toContain('>Avbryt<');
    expect(html).toContain('>Slett<');
  });

  it('bruker default-labels når bekreftLabel/avbrytLabel ikke er oppgitt', () => {
    const html = render({
      tittel: 'Slett kjøp?',
      melding: 'Dette kan ikke angres.',
      onBekreft: vi.fn(),
      onAvbryt: vi.fn(),
    });

    expect(html).toContain('>Avbryt<');
    expect(html).toContain('>Slett<');
  });

  it('bekreft-knappen bruker .knapp-fare (destruktiv handling, --farge-danger)', () => {
    const html = render({
      tittel: 'Slett kjøp?',
      melding: 'Dette kan ikke angres.',
      onBekreft: vi.fn(),
      onAvbryt: vi.fn(),
    });

    expect(html).toContain('knapp-fare');
    expect(html).toContain('knapp-sekundaer');
  });

  it('venter: true deaktiverer begge knappene', () => {
    const html = render({
      tittel: 'Slett kjøp?',
      melding: 'Dette kan ikke angres.',
      onBekreft: vi.fn(),
      onAvbryt: vi.fn(),
      venter: true,
    });

    const antallDisabled = (html.match(/disabled=""/g) ?? []).length;
    expect(antallDisabled).toBe(2);
  });

  it('venter: false (standard) — ingen knapper er deaktivert', () => {
    const html = render({
      tittel: 'Slett kjøp?',
      melding: 'Dette kan ikke angres.',
      onBekreft: vi.fn(),
      onAvbryt: vi.fn(),
    });

    expect(html).not.toContain('disabled');
  });

  it('Patch 5: rota har tabIndex=-1 (fokuserbar via useEffect ved åpning, ingen fokus-felle)', () => {
    const html = render({
      tittel: 'Slett kjøp?',
      melding: 'Dette kan ikke angres.',
      onBekreft: vi.fn(),
      onAvbryt: vi.fn(),
    });

    expect(html).toContain('tabindex="-1"');
  });

  it('Patch 5: aria-describedby på rota peker på meldingsavsnittets id', () => {
    const html = render({
      tittel: 'Slett kjøp?',
      melding: 'Dette kan ikke angres.',
      onBekreft: vi.fn(),
      onAvbryt: vi.fn(),
    });

    const describedByMatch = html.match(/aria-describedby="([^"]+)"/);
    expect(describedByMatch).not.toBeNull();
    const meldingId = describedByMatch![1];
    expect(html).toContain(`<p id="${meldingId}" class="bekreftelsesark__melding">Dette kan ikke angres.</p>`);
  });
});
