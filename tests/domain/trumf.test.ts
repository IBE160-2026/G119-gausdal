import { describe, expect, it } from 'vitest';
import {
  beregnOverfortOgVentendeTrumfPoeng,
  beregnTrumfBonusOre,
  beregnTrumfPoeng,
  erTorsdag,
} from '../../src/domain/trumf';

const TRUMF_BONUS = 1;
const TRUMF_BONUS_TRIPPEL = 3;
const TRUMF_TIL_EUROBONUS = 13.5;
// FR-17/spec-3-1: 200 Trumf-kroner i øre (docs/verifiseringsliste.md punkt 4) --
// aldri hardkodet inni domain/trumf.ts selv, se Intent.
const OVERFORINGSGRENSE_ORE = 20000;

// FR-12: 2. desember 2026 er en onsdag, 3. desember 2026 er en torsdag
// (bekreftet mot systemklokken i denne sesjonen).
describe('erTorsdag (FR-12)', () => {
  it('returnerer true for en torsdag', () => {
    expect(erTorsdag(new Date('2026-12-03T12:00:00Z'))).toBe(true);
  });

  it('returnerer false for en onsdag', () => {
    expect(erTorsdag(new Date('2026-12-02T12:00:00Z'))).toBe(false);
  });

  it('3 % brukes aldri på andre dager enn torsdag — funksjonen skiller alle ukedager', () => {
    for (let dag = 0; dag <= 6; dag += 1) {
      // 2026-12-06 er en søndag (dag 0) — legger til `dag` dager derfra.
      const dato = new Date('2026-12-06T12:00:00Z');
      dato.setDate(dato.getDate() + dag);
      expect(erTorsdag(dato)).toBe(dag === 4);
    }
  });
});

// FR-14 / NFR-3 / AD-5 / AR-12: alle 15 radene i testtabellen
// (docs/vedlegg-satser.md), kolonnene "Trumf-kroner" og "Forventet
// Trumf-poeng" — regnet for hånd og bekreftet på nytt her. Beløp/Trumf-
// kroner i øre (AD-5).
describe('beregnTrumfBonusOre (FR-14)', () => {
  it('rad 1/2: 450 kr, vanlig, Trumf-butikk -> 450 øre (4,50 kr)', () => {
    expect(beregnTrumfBonusOre(45000, TRUMF_BONUS, true)).toBe(450);
  });

  it('rad 3: 450 kr, Trippel-Trumf-torsdag, Trumf-butikk -> 1350 øre (13,50 kr)', () => {
    expect(beregnTrumfBonusOre(45000, TRUMF_BONUS_TRIPPEL, true)).toBe(1350);
  });

  it('rad 4/5: 99 kr, vanlig, Trumf-butikk -> 99 øre (0,99 kr)', () => {
    expect(beregnTrumfBonusOre(9900, TRUMF_BONUS, true)).toBe(99);
  });

  it('rad 6: 99 kr, butikk utenfor de ni -> 0, uansett beløp', () => {
    expect(beregnTrumfBonusOre(9900, TRUMF_BONUS, false)).toBe(0);
  });

  it('rad 7: 1000 kr, butikk utenfor de ni -> 0', () => {
    expect(beregnTrumfBonusOre(100000, TRUMF_BONUS, false)).toBe(0);
  });

  it('rad 8: 1000 kr, vanlig, Trumf-butikk -> 1000 øre (10,00 kr)', () => {
    expect(beregnTrumfBonusOre(100000, TRUMF_BONUS, true)).toBe(1000);
  });

  it('rad 9: 1000 kr, Trippel-Trumf-torsdag, Trumf-butikk -> 3000 øre (30,00 kr)', () => {
    expect(beregnTrumfBonusOre(100000, TRUMF_BONUS_TRIPPEL, true)).toBe(3000);
  });

  it('rad 10: 0 kr (grensetilfelle) -> 0', () => {
    expect(beregnTrumfBonusOre(0, TRUMF_BONUS, true)).toBe(0);
  });

  it('rad 11: 1 kr (grensetilfelle) -> 1 øre (0,01 kr)', () => {
    expect(beregnTrumfBonusOre(100, TRUMF_BONUS, true)).toBe(1);
  });

  it('rad 12: 12 345,67 kr (høyt beløp) -> 12 345 øre (123,45 kr)', () => {
    expect(beregnTrumfBonusOre(1234567, TRUMF_BONUS, true)).toBe(12345);
  });

  it('rad 13: 250 kr, Trippel-Trumf-torsdag -> 750 øre (7,50 kr)', () => {
    expect(beregnTrumfBonusOre(25000, TRUMF_BONUS_TRIPPEL, true)).toBe(750);
  });

  it('rad 14: 575 kr, vanlig -> 575 øre (5,75 kr)', () => {
    expect(beregnTrumfBonusOre(57500, TRUMF_BONUS, true)).toBe(575);
  });

  it('rad 15: 5000 kr, vanlig -> 5000 øre (50,00 kr)', () => {
    expect(beregnTrumfBonusOre(500000, TRUMF_BONUS, true)).toBe(5000);
  });

  it('bruker bare argumentene den får, uansett sats (SK-5/AR-4: kilde-agnostisk)', () => {
    expect(beregnTrumfBonusOre(100000, 2, true)).toBe(2000);
  });

  it('butikk-sjekken går foran satsen -- false gir 0 selv med Trippel-Trumf-satsen', () => {
    expect(beregnTrumfBonusOre(100000, TRUMF_BONUS_TRIPPEL, false)).toBe(0);
  });
});

describe('beregnTrumfPoeng (FR-14)', () => {
  it('rad 1/2: 450 øre Trumf-kroner, vanlig -> 60 poeng (60,75 rundet ned)', () => {
    expect(beregnTrumfPoeng(450, TRUMF_TIL_EUROBONUS)).toBe(60);
  });

  it('rad 3: 1350 øre Trumf-kroner, Trippel-Trumf -> 182 poeng (182,25 rundet ned)', () => {
    expect(beregnTrumfPoeng(1350, TRUMF_TIL_EUROBONUS)).toBe(182);
  });

  it('rad 4/5: 99 øre Trumf-kroner -> 13 poeng (13,365 rundet ned)', () => {
    expect(beregnTrumfPoeng(99, TRUMF_TIL_EUROBONUS)).toBe(13);
  });

  it('rad 6/7: 0 øre Trumf-kroner (butikk utenfor de ni) -> 0 poeng', () => {
    expect(beregnTrumfPoeng(0, TRUMF_TIL_EUROBONUS)).toBe(0);
  });

  it('rad 8: 1000 øre Trumf-kroner -> 135 poeng (eksakt)', () => {
    expect(beregnTrumfPoeng(1000, TRUMF_TIL_EUROBONUS)).toBe(135);
  });

  it('rad 9: 3000 øre Trumf-kroner, Trippel-Trumf -> 405 poeng (eksakt)', () => {
    expect(beregnTrumfPoeng(3000, TRUMF_TIL_EUROBONUS)).toBe(405);
  });

  it('rad 10: 0 øre (grensetilfelle) -> 0 poeng', () => {
    expect(beregnTrumfPoeng(0, TRUMF_TIL_EUROBONUS)).toBe(0);
  });

  it('rad 11: 1 øre (grensetilfelle) -> 0 poeng (0,135 rundet ned)', () => {
    expect(beregnTrumfPoeng(1, TRUMF_TIL_EUROBONUS)).toBe(0);
  });

  it('rad 12: 12 345 øre Trumf-kroner (høyt beløp) -> 1666 poeng (1666,575 rundet ned)', () => {
    expect(beregnTrumfPoeng(12345, TRUMF_TIL_EUROBONUS)).toBe(1666);
  });

  it('rad 13: 750 øre Trumf-kroner, Trippel-Trumf -> 101 poeng (101,25 rundet ned)', () => {
    expect(beregnTrumfPoeng(750, TRUMF_TIL_EUROBONUS)).toBe(101);
  });

  it('rad 14: 575 øre Trumf-kroner -> 77 poeng (77,625 rundet ned)', () => {
    expect(beregnTrumfPoeng(575, TRUMF_TIL_EUROBONUS)).toBe(77);
  });

  it('rad 15: 5000 øre Trumf-kroner -> 675 poeng (eksakt)', () => {
    expect(beregnTrumfPoeng(5000, TRUMF_TIL_EUROBONUS)).toBe(675);
  });

  it('bruker bare argumentene den får, uansett sats (SK-5/AR-4: kilde-agnostisk)', () => {
    expect(beregnTrumfPoeng(1000, 10)).toBe(100);
  });
});

// FR-17 / AR-12: grensetilfellene fra spec-3-1s AC (0, 199,99, 200, 400
// Trumf-kroner), pluss "ikke koblet"-regelen (FR-5).
describe('beregnOverfortOgVentendeTrumfPoeng (FR-17)', () => {
  it('0 Trumf-kroner, koblet -> 0 overført, 0 ventende', () => {
    expect(beregnOverfortOgVentendeTrumfPoeng(0, OVERFORINGSGRENSE_ORE, TRUMF_TIL_EUROBONUS, true)).toEqual({
      overfortPoeng: 0,
      ventendePoeng: 0,
      ventendeKronerOre: 0,
    });
  });

  it('199,99 Trumf-kroner (19 999 øre), koblet -> ikke nok for en hel grense, alt ventende', () => {
    expect(
      beregnOverfortOgVentendeTrumfPoeng(19999, OVERFORINGSGRENSE_ORE, TRUMF_TIL_EUROBONUS, true),
    ).toEqual({
      overfortPoeng: 0,
      ventendePoeng: 2699, // 19999 * 13,5 / 100 = 2699,865, rundet ned
      ventendeKronerOre: 19999,
    });
  });

  it('200 Trumf-kroner (20 000 øre), koblet -> nøyaktig én hel grense, 2700 poeng overført, 0 ventende', () => {
    expect(
      beregnOverfortOgVentendeTrumfPoeng(20000, OVERFORINGSGRENSE_ORE, TRUMF_TIL_EUROBONUS, true),
    ).toEqual({
      overfortPoeng: 2700,
      ventendePoeng: 0,
      ventendeKronerOre: 0,
    });
  });

  it('400 Trumf-kroner (40 000 øre), koblet -> to hele grenser, 5400 poeng overført, 0 ventende', () => {
    expect(
      beregnOverfortOgVentendeTrumfPoeng(40000, OVERFORINGSGRENSE_ORE, TRUMF_TIL_EUROBONUS, true),
    ).toEqual({
      overfortPoeng: 5400,
      ventendePoeng: 0,
      ventendeKronerOre: 0,
    });
  });

  it('439,99 Trumf-kroner (43 999 øre), koblet -> to hele grenser overført, resten ventende', () => {
    expect(
      beregnOverfortOgVentendeTrumfPoeng(43999, OVERFORINGSGRENSE_ORE, TRUMF_TIL_EUROBONUS, true),
    ).toEqual({
      overfortPoeng: 5400,
      ventendePoeng: 539, // 3999 øre * 13,5 / 100 = 539,865, rundet ned
      ventendeKronerOre: 3999,
    });
  });

  it('Trumf ikke koblet (FR-5) -> 0 overført og 0 ventende, uansett opptjent beløp', () => {
    expect(
      beregnOverfortOgVentendeTrumfPoeng(40000, OVERFORINGSGRENSE_ORE, TRUMF_TIL_EUROBONUS, false),
    ).toEqual({
      overfortPoeng: 0,
      ventendePoeng: 0,
      ventendeKronerOre: 0,
    });
  });

  it('bruker bare argumentene den får, uansett grense/sats (SK-5/AR-4: kilde-agnostisk)', () => {
    expect(beregnOverfortOgVentendeTrumfPoeng(10000, 5000, 10, true)).toEqual({
      overfortPoeng: 1000, // 2 hele grenser à 5000 øre = 10000 øre overført, 10000*10/100
      ventendePoeng: 0,
      ventendeKronerOre: 0,
    });
  });
});

// Pipeline-test: beregnTrumfBonusOre sitt resultat sendt rett inn i
// beregnTrumfPoeng for samme rad -- fanger en øre/kroner-forveksling i
// grensesnittet mellom de to funksjonene, ikke bare uavhengige, hardkodede
// mellomverdier.
describe('beregnTrumfBonusOre -> beregnTrumfPoeng sammen (FR-14)', () => {
  it('rad 1: 450 kr, vanlig, Trumf-butikk -> 60 poeng totalt', () => {
    const trumfKronerOre = beregnTrumfBonusOre(45000, TRUMF_BONUS, true);
    expect(beregnTrumfPoeng(trumfKronerOre, TRUMF_TIL_EUROBONUS)).toBe(60);
  });

  it('rad 3: 450 kr, Trippel-Trumf-torsdag, Trumf-butikk -> 182 poeng totalt', () => {
    const trumfKronerOre = beregnTrumfBonusOre(45000, TRUMF_BONUS_TRIPPEL, true);
    expect(beregnTrumfPoeng(trumfKronerOre, TRUMF_TIL_EUROBONUS)).toBe(182);
  });
});
