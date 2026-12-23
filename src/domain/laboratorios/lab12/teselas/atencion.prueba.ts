import { fc, test } from '@fast-check/vitest';
import { describe, expect, it } from 'vitest';
import {
  conUnoMas,
  diferencia,
  entradasDe,
  sobreLaMarcha,
  salidaGuardada,
  salidaSinGuardar,
} from './atencion.ts';
import type { Resumen } from './atencion.ts';
import type { Atencion } from './programa.ts';

const PROGRAMA: Atencion = { que: 'atencion', posiciones: 12, ancho: 3, manera: 'sin-guardar', tesela: 4 };

const VACIO: Resumen = { mayor: Number.NEGATIVE_INFINITY, suma: 0, salida: [] };

describe('la softmax sobre la marcha', () => {
  it('con el primero, el mayor es él y la suma es uno', () => {
    expect(conUnoMas(VACIO, 3, [2, 4])).toEqual({ mayor: 3, suma: 1, salida: [2, 4] });
  });

  it('si llega uno menor, solo se añade', () => {
    const { mayor, suma, salida } = conUnoMas({ mayor: 1, suma: 1, salida: [2] }, 0, [10]);
    expect(mayor).toBe(1);
    expect(suma).toBeCloseTo(1 + Math.exp(-1), 12);
    expect(salida[0]).toBeCloseTo(2 + 10 * Math.exp(-1), 12);
  });

  it('si llega uno mayor, lo de antes encoge', () => {
    const { mayor, suma, salida } = conUnoMas({ mayor: 1, suma: 2, salida: [2] }, 3, [10]);
    expect(mayor).toBe(3);
    expect(suma).toBeCloseTo(2 * Math.exp(-2) + 1, 12);
    expect(salida[0]).toBeCloseTo(2 * Math.exp(-2) + 10, 12);
  });

  test.prop([fc.array(fc.double({ min: -700, max: 700, noNaN: true }), { minLength: 1, maxLength: 20 })])(
    'da lo mismo que tener la fila entera delante, y no se sale de rango',
    (parecidos) => {
      const { mayor, suma } = parecidos.reduce((antes, uno) => conUnoMas(antes, uno, []), VACIO);
      const elMayor = Math.max(...parecidos);
      const deUnaVez = parecidos.reduce((total, uno) => total + Math.exp(uno - elMayor), 0);
      expect(mayor).toBe(elMayor);
      expect(suma / deUnaVez).toBeCloseTo(1, 9);
    },
  );
});

describe('las dos maneras', () => {
  it('dan la misma salida', () => {
    expect(diferencia(PROGRAMA)).toBeLessThan(1e-12);
    expect(salidaSinGuardar(PROGRAMA)).toHaveLength(12);
    expect(salidaGuardada(PROGRAMA).every((fila) => fila.length === 3)).toBe(true);
  });

  it('cada salida es una media de los valores: no se sale de ellos', () => {
    const { V } = entradasDe(PROGRAMA);
    for (const fila of salidaGuardada(PROGRAMA)) {
      for (const [c, uno] of fila.entries()) {
        const columna = V.map((valor) => valor[c] ?? 0);
        expect(uno).toBeGreaterThan(Math.min(...columna));
        expect(uno).toBeLessThan(Math.max(...columna));
      }
    }
  });

  it('las entradas son siempre las mismas, entre -1 y 1', () => {
    const { Q, K, V } = entradasDe(PROGRAMA);
    expect(entradasDe(PROGRAMA)).toEqual({ Q, K, V });
    const todos = [Q, K, V].flat(2);
    expect(todos).toHaveLength(3 * 12 * 3);
    expect(Math.min(...todos)).toBeLessThan(-0.8);
    expect(Math.min(...todos)).toBeGreaterThanOrEqual(-1);
    expect(Math.max(...todos)).toBeGreaterThan(0.8);
    expect(Math.max(...todos)).toBeLessThanOrEqual(1);
  });

  it('a medias, dice cuál ha sido la última pareja', () => {
    expect(sobreLaMarcha(PROGRAMA, 0).ultima).toBeNull();
    const { ultima, resumenes } = sobreLaMarcha(PROGRAMA, 6);
    expect(ultima?.letras).toEqual({ i: 1, j: 1, k: 0 });
    expect(ultima?.despues).toEqual(resumenes[1]);
    expect(resumenes[2]).toEqual(VACIO);
  });
});
