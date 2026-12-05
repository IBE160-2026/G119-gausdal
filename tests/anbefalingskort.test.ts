import { describe, expect, it } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import Anbefalingskort from '../src/app/components/anbefalingskort';

// Review-triage (Story 4.2, patch 6, 2026-12-05): Anbefalingskort er en ren
// funksjonskomponent (ingen hooks/database/nettverk) — kalles direkte og
// rendres med renderToStaticMarkup, samme mønster som
// tests/kjopsrad.test.ts/tests/poengfordeling.test.ts. Dekker det
// komponent-rendrings-laget beregn-visning.test.ts (data-laget) ikke
// beviser: "Anbefalt"-merkelappen, "ca."-prefikset, godtas-teksten og
// trumfForklaring-teksten faktisk i HTML-en.
describe('Anbefalingskort (spec-4-2)', () => {
  it('anbefalt: true -> "Anbefalt"-merkelapp vises, kortets klasse får --anbefalt', () => {
    const html = renderToStaticMarkup(
      Anbefalingskort({
        navn: 'Amex Elite',
        butikkNavn: 'KIWI',
        kortpoeng: 160,
        trumfPoeng: 108,
        trumfStottet: true,
        trumfForklaring: null,
        godtas: true,
        anbefalt: true,
      }),
    );

    expect(html).toContain('Anbefalt');
    expect(html).toContain('anbefalingskort anbefalingskort--anbefalt');
  });

  it('anbefalt: false -> ingen "Anbefalt"-merkelapp, ingen --anbefalt-klasse', () => {
    const html = renderToStaticMarkup(
      Anbefalingskort({
        navn: 'Mastercard Premium',
        butikkNavn: 'KIWI',
        kortpoeng: 120,
        trumfPoeng: 108,
        trumfStottet: true,
        trumfForklaring: null,
        godtas: true,
        anbefalt: false,
      }),
    );

    expect(html).not.toContain('Anbefalt');
    expect(html).not.toContain('--anbefalt');
  });

  it('trumfStottet: true, trumfPoeng > 0 -> "ca."-prefiks på Trumf-raden', () => {
    const html = renderToStaticMarkup(
      Anbefalingskort({
        navn: 'Amex Elite',
        butikkNavn: 'KIWI',
        kortpoeng: 160,
        trumfPoeng: 108,
        trumfStottet: true,
        trumfForklaring: null,
        godtas: true,
        anbefalt: false,
      }),
    );

    expect(html).toContain('ca. 108 poeng');
  });

  it('trumfStottet: false -> eksakt "0 poeng" (ingen "ca.")', () => {
    const html = renderToStaticMarkup(
      Anbefalingskort({
        navn: 'Amex Elite',
        butikkNavn: 'En butikk utenfor de ni',
        kortpoeng: 160,
        trumfPoeng: 0,
        trumfStottet: false,
        trumfForklaring: 'Denne butikken gir ikke Trumf-poeng i appen ennå.',
        godtas: true,
        anbefalt: false,
      }),
    );

    expect(html).not.toContain('ca.');
    expect(html).toContain('0 poeng');
  });

  it('trumfForklaring: "butikk utenfor de ni"-teksten vises ordrett når satt', () => {
    const html = renderToStaticMarkup(
      Anbefalingskort({
        navn: 'Amex Elite',
        butikkNavn: 'En butikk utenfor de ni',
        kortpoeng: 160,
        trumfPoeng: 0,
        trumfStottet: false,
        trumfForklaring: 'Denne butikken gir ikke Trumf-poeng i appen ennå.',
        godtas: true,
        anbefalt: false,
      }),
    );

    expect(html).toContain('Denne butikken gir ikke Trumf-poeng i appen ennå.');
  });

  // Review-triage patch 1: den NYE "ikke koblet"-forklaringen (butikken ER
  // støttet, bare ikke koblet) skal rendres ordrett, og ALDRI sammen med
  // "utenfor de ni"-teksten.
  it('trumfForklaring: "ikke koblet"-teksten vises ordrett, og "utenfor de ni"-teksten vises IKKE i tillegg', () => {
    const html = renderToStaticMarkup(
      Anbefalingskort({
        navn: 'Amex Elite',
        butikkNavn: 'KIWI',
        kortpoeng: 160,
        trumfPoeng: 0,
        trumfStottet: true,
        trumfForklaring: 'Du har ikke koblet Trumf til EuroBonus.',
        godtas: true,
        anbefalt: false,
      }),
    );

    expect(html).toContain('Du har ikke koblet Trumf til EuroBonus.');
    expect(html).not.toContain('Denne butikken gir ikke Trumf-poeng i appen ennå.');
  });

  it('trumfForklaring: null -> ingen forklaringstekst for Trumf-raden', () => {
    const html = renderToStaticMarkup(
      Anbefalingskort({
        navn: 'Amex Elite',
        butikkNavn: 'KIWI',
        kortpoeng: 160,
        trumfPoeng: 108,
        trumfStottet: true,
        trumfForklaring: null,
        godtas: true,
        anbefalt: false,
      }),
    );

    expect(html).not.toContain('Du har ikke koblet Trumf til EuroBonus.');
    expect(html).not.toContain('Denne butikken gir ikke Trumf-poeng i appen ennå.');
  });

  it('godtas: true -> "Godtas i {butikk}."', () => {
    const html = renderToStaticMarkup(
      Anbefalingskort({
        navn: 'Amex Elite',
        butikkNavn: 'KIWI',
        kortpoeng: 160,
        trumfPoeng: 108,
        trumfStottet: true,
        trumfForklaring: null,
        godtas: true,
        anbefalt: false,
      }),
    );

    expect(html).toContain('Godtas i KIWI.');
  });

  it('godtas: false -> "Godtas ikke her." (ikke butikknavnet)', () => {
    const html = renderToStaticMarkup(
      Anbefalingskort({
        navn: 'Amex Elite',
        butikkNavn: 'En butikk utenfor de ni',
        kortpoeng: 160,
        trumfPoeng: 0,
        trumfStottet: false,
        trumfForklaring: 'Denne butikken gir ikke Trumf-poeng i appen ennå.',
        godtas: false,
        anbefalt: false,
      }),
    );

    expect(html).toContain('Godtas ikke her.');
  });

  it('viser kortnavn-tittel og sum (kortpoeng + trumfPoeng)', () => {
    const html = renderToStaticMarkup(
      Anbefalingskort({
        navn: 'Amex Elite',
        butikkNavn: 'KIWI',
        kortpoeng: 160,
        trumfPoeng: 108,
        trumfStottet: true,
        trumfForklaring: null,
        godtas: true,
        anbefalt: true,
      }),
    );

    expect(html).toContain('Amex Elite');
    expect(html).toContain('Sum: 268 poeng');
  });
});
