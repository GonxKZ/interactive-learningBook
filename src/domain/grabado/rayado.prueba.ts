import fc from 'fast-check';
import { describe, expect, it } from 'vitest';
import { unidad } from '../montaje/algebra.ts';
import { LUZ } from '../montaje/camara.ts';
import type { V3 } from '../montaje/montaje.ts';
import { aristaPara, lineasPara, PASO_MINIMO, TINTAS, tonoDeLuz, tonoFinal } from './rayado.ts';

const enContra: V3 = [-LUZ[0], -LUZ[1], -LUZ[2]];

describe('el tono de una cara', () => {
  it('es casi blanco de cara a la luz y el más oscuro de espaldas', () => {
    expect(tonoDeLuz(LUZ)).toBeCloseTo(0.04, 12);
    expect(tonoDeLuz(enContra)).toBeCloseTo(0.6, 12);
  });

  it('a medio camino entre la luz y la sombra está justo en medio', () => {
    // Con el coseno en 0,25 la cuenta da media luz: (0,25 + 0,35) / 1,2.
    const alLado = unidad([LUZ[1], -LUZ[0], 0]);
    const seno = Math.sqrt(1 - 0.25 ** 2);
    const normal: V3 = [
      LUZ[0] * 0.25 + alLado[0] * seno,
      LUZ[1] * 0.25 + alLado[1] * seno,
      LUZ[2] * 0.25 + alLado[2] * seno,
    ];
    expect(tonoDeLuz(normal)).toBeCloseTo(0.32, 12);
  });

  it('cuanto más se aparta de la luz, más oscuro', () => {
    const alLado = unidad([LUZ[1], -LUZ[0], 0]);
    const girada = (grados: number): V3 => {
      const [c, s] = [Math.cos((grados * Math.PI) / 180), Math.sin((grados * Math.PI) / 180)];
      return [LUZ[0] * c + alLado[0] * s, LUZ[1] * c + alLado[1] * s, LUZ[2] * c + alLado[2] * s];
    };
    const tonos = [0, 30, 60, 90, 120, 180].map((grados) => tonoDeLuz(girada(grados)));
    expect(tonos).toEqual(tonos.toSorted((a, b) => a - b));
    expect(tonos[2]).toBeGreaterThan(tonos[1] ?? 1);
  });
});

describe('las líneas que tocan a cada tamaño', () => {
  const tamanos = fc.double({ min: 0.01, max: 5000, noNaN: true });

  it('nunca se juntan menos de lo que imprime la pluma, ni llegan a separarse el doble', () => {
    fc.assert(
      fc.property(tamanos, (puntos) => {
        const { paso, separacion, nuevas } = lineasPara(puntos);
        expect(separacion).toBeCloseTo(puntos * paso, 9);
        expect(separacion).toBeGreaterThanOrEqual(PASO_MINIMO - 1e-9);
        expect(separacion).toBeLessThan(PASO_MINIMO * 2 + 1e-9);
        expect(nuevas).toBeGreaterThanOrEqual(0);
        expect(nuevas).toBeLessThanOrEqual(1);
      }),
    );
  });

  it('al doble de tamaño hay el doble de líneas en el mismo sitio, y ninguna se mueve', () => {
    fc.assert(
      fc.property(tamanos, (puntos) => {
        const [una, doble] = [lineasPara(puntos), lineasPara(puntos * 2)];
        expect(doble.paso).toBe(una.paso / 2);
        expect(doble.separacion).toBeCloseTo(una.separacion, 9);
        expect(doble.nuevas).toBeCloseTo(una.nuevas, 9);
      }),
    );
  });

  it('las nuevas nacen sin grosor y acaban tan gruesas como las otras, así que no se nota el cambio', () => {
    expect(lineasPara(PASO_MINIMO)).toEqual({ paso: 1, separacion: PASO_MINIMO, nuevas: 0 });
    expect(lineasPara(PASO_MINIMO * 1.5).nuevas).toBeCloseTo(0.5, 12);
    expect(lineasPara(PASO_MINIMO * 1.25).nuevas).toBeCloseTo(0.15625, 12);
    expect(lineasPara(PASO_MINIMO * 1.999_999).nuevas).toBeCloseTo(1, 6);
  });
});

describe('la tinta de cada material', () => {
  it('con la misma luz, la resina sale más oscura que el silicio, y el silicio más que el estaño', () => {
    const con = (material: 'resina' | 'silicio' | 'estaño'): number => tonoFinal(0.3, TINTAS[material]);
    expect(con('resina')).toBeGreaterThan(con('silicio'));
    expect(con('silicio')).toBeGreaterThan(con('estaño'));
    expect(tonoFinal(0.5, { oscuridad: 0.5 })).toBeCloseTo(0.72, 12);
  });

  it('aclarar una pieza la distingue de su vecina sin salirse del papel ni pasar de negro', () => {
    expect(tonoFinal(0.5, { oscuridad: 0.5 }, 1)).toBeCloseTo(0.6, 12);
    expect(tonoFinal(0, { oscuridad: 0 }, 1)).toBe(0);
    expect(tonoFinal(1, { oscuridad: 1 })).toBe(1);
  });

  it('el papel se queda casi sin rayar, y con poca sombra, en blanco', () => {
    expect(tonoFinal(0.1, TINTAS.papel)).toBe(0);
    expect(tonoFinal(0.5, { oscuridad: 0, trazo: 'apenas' })).toBeCloseTo(0.248, 12);
    expect(tonoFinal(0.5, { oscuridad: 0, trazo: 'de-pie' })).toBeCloseTo(0.41, 12);
  });
});

it('lo pequeño se dibuja con pluma más fina, y lo grande con la misma', () => {
  expect(aristaPara(2)).toBeCloseTo(0.24, 12);
  expect([aristaPara(8), aristaPara(60)]).toEqual([0.9, 0.9]);
});
