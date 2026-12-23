import fc from 'fast-check';
import { describe, expect, it } from 'vitest';
import {
  consumo,
  FRECUENCIA_MAXIMA,
  MAXIMO_DE_NUCLEOS,
  PASO,
} from '#dominio/instrumentos/ins-frecuencia-y-potencia/modelo.ts';
import { ANCHO_MAXIMO, pilaDe, rayasDe } from './geometria.ts';

const LIMITE = 65_000;
const ajuste = fc.record({
  nucleos: fc.integer({ min: 1, max: MAXIMO_DE_NUCLEOS }),
  frecuencia: fc.integer({ min: 1, max: FRECUENCIA_MAXIMA / PASO }).map((pasos) => pasos * PASO),
  limite: fc.constant(LIMITE),
});

describe('la pila', () => {
  it('su superficie son los vatios, y la del límite, los del disipador', () => {
    fc.assert(
      fc.property(ajuste, (estado) => {
        const { ancho, trabajo, fuga, techo } = pilaDe(estado);
        expect(ancho * (trabajo + fuga) * 10).toBeCloseTo(consumo(estado).total / 1000, 0);
        expect(ancho * techo * 10).toBeCloseTo(LIMITE / 1000, 6);
      }),
    );
  });

  it('pasa del techo justo cuando no cabe, y siempre entra en la regla', () => {
    fc.assert(
      fc.property(ajuste, (estado) => {
        const { trabajo, fuga, techo, regla, cabe, ancho } = pilaDe(estado);
        expect(trabajo + fuga).toBeLessThanOrEqual(regla);
        expect(ancho).toBeLessThanOrEqual(ANCHO_MAXIMO);
        // El modelo redondea a milivatios, así que en la raya se perdona una milésima.
        if (Math.abs(trabajo + fuga - techo) > 0.001) expect(trabajo + fuga < techo).toBe(cabe);
      }),
    );
  });

  it('dos procesadores que caben se miden con la misma regla', () => {
    expect(pilaDe({ nucleos: 1, frecuencia: 4400, limite: LIMITE }).regla).toBe(14);
    expect(pilaDe({ nucleos: 2, frecuencia: 3200, limite: LIMITE }).regla).toBe(14);
  });
});

describe('la regla', () => {
  it('no lleva más de ocho rayas', () => {
    expect(rayasDe(14)).toEqual([0, 2, 4, 6, 8, 10, 12, 14]);
    expect(rayasDe(98)).toEqual([0, 20, 40, 60, 80]);
  });
});
