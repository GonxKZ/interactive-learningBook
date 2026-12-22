import { describe, expect, it } from 'vitest';
import { DESVIO_AL_REPARTIR, estadoDelBanco, programar, TIEMPOS } from './banco-ddr3.ts';
import type { Paso } from './banco-ddr3.ts';

const ABRIR: Paso = { orden: 'activar', fila: 7 };
const LEER: Paso = { orden: 'leer', columna: 0 };
const CERRAR: Paso = { orden: 'cerrar' };
const horas = (...pasos: readonly Paso[]) => programar(pasos).map(({ desde, hasta }) => [desde, hasta]);

const tramos = programar([ABRIR, LEER, CERRAR, { orden: 'activar', fila: 9 }]);
const en = (ns: number) => estadoDelBanco(tramos, ns);
const CIERRA = TIEMPOS.tRAS;
const REPOSA = CIERRA + TIEMPOS.tRP;

describe('programar', () => {
  it('no lee hasta tRCD, no cierra hasta tRAS y no vuelve a abrir hasta tRP', () => {
    expect(horas(ABRIR, LEER, CERRAR, ABRIR)).toEqual([
      [0, 13.75],
      [13.75, 32.5],
      [35, 48.75],
      [48.75, 62.5],
    ]);
  });

  it('pone una ráfaga detrás de otra, sin hueco entre los datos', () => {
    expect(horas(ABRIR, LEER, LEER)).toEqual([
      [0, 13.75],
      [13.75, 32.5],
      [18.75, 37.5],
    ]);
  });

  it('cierra a los 7,5 ns de la última lectura, si para entonces ya ha pasado tRAS', () => {
    const cierre = (lecturas: number) =>
      horas(ABRIR, ...Array.from({ length: lecturas }, () => LEER), CERRAR).at(-1);
    expect([0, 1, 3, 4, 5].map(cierre)).toEqual([
      [35, 48.75],
      [35, 48.75],
      [35, 48.75],
      [36.25, 50],
      [41.25, 55],
    ]);
  });

  it('no admite leer ni cerrar sin una fila abierta, ni abrir otra sin cerrar la que hay', () => {
    expect(() => programar([LEER])).toThrow('No se puede leer: no hay ninguna fila abierta');
    expect(() => programar([CERRAR])).toThrow('No se puede cerrar: no hay ninguna fila abierta');
    expect(() => programar([ABRIR, CERRAR, LEER])).toThrow(RangeError);
    expect(() => programar([ABRIR, { orden: 'activar', fila: 9 }])).toThrow(
      'No se puede abrir la fila 9: sigue abierta la 7',
    );
  });

  it('cuenta tRAS desde la fila que está abierta, no desde la primera', () => {
    expect(horas(ABRIR, CERRAR, ABRIR, CERRAR).at(-1)).toEqual([83.75, 97.5]);
  });
});

describe('estadoDelBanco', () => {
  it('abre la fila que se le pide, la cierra cuando se manda y abre la siguiente', () => {
    expect(en(-1)).toEqual({ fila: null, palabra: 0, desvio: 0, carga: 1, dato: null });
    expect([0, CIERRA, REPOSA - 0.01, REPOSA].map((ns) => en(ns).fila)).toEqual([7, 7, 7, 9]);
    const sola = programar([ABRIR, CERRAR]);
    expect(estadoDelBanco(sola, REPOSA)).toEqual({ fila: null, palabra: 0, desvio: 0, carga: 1, dato: null });
  });

  it('sube la línea de palabra en 2,5 ns y la baja en otros tantos', () => {
    expect([0, 1.25, 2.5, 20].map((ns) => en(ns).palabra)).toEqual([0, 0.5, 1, 1]);
    expect([0, 1.25, 2.5, 10].map((ns) => en(CIERRA + ns).palabra)).toEqual([1, 0.5, 0, 0]);
  });

  it('al abrirla, la celda y la línea acaban a la misma tensión', () => {
    expect(en(1)).toMatchObject({ desvio: 0, carga: 1 });
    const { desvio, carga } = en(5.99);
    expect(desvio).toBeCloseTo(DESVIO_AL_REPARTIR, 2);
    expect(Math.abs(carga - 0.5 - desvio)).toBeLessThan(0.01);
    // Un tiempo característico después de empezar se ha repartido el 63 %.
    expect(en(2.3).desvio).toBeCloseTo(0.09 * 0.632, 3);
    expect(en(2.3).carga).toBeCloseTo(1 - 0.41 * 0.632, 3);
  });

  it('el amplificador lleva la línea al 90 % en tRCD y llena la celda en tRAS', () => {
    // Kim 2012, figura 4.
    expect(en(6).desvio).toBeCloseTo(0.09, 6);
    expect(en((6 + TIEMPOS.tRCD) / 2).desvio).toBeCloseTo(Math.sqrt(0.09 * 0.4), 6);
    expect(en(TIEMPOS.tRCD).desvio).toBeCloseTo(0.4, 6);
    expect(en(TIEMPOS.tRCD).carga).toBeCloseTo(0.9, 6);
    expect(en(TIEMPOS.tRCD + TIEMPOS.tRAS / 4.5 - TIEMPOS.tRCD / 4.5).desvio).toBeCloseTo(
      0.5 - 0.1 / Math.E,
      6,
    );
    expect(en(CIERRA).carga).toBeGreaterThan(0.99);
  });

  it('al cerrarla, la celda se queda llena y la línea vuelve a la mitad', () => {
    const { desvio, carga } = en(CIERRA);
    expect(en(CIERRA + 2.5).desvio).toBeCloseTo(desvio, 9);
    expect(en(CIERRA + 4.9).desvio).toBeCloseTo(desvio / Math.E, 9);
    expect(en(REPOSA - 0.01).desvio).toBeLessThan(0.01);
    expect(en(REPOSA - 0.01).carga).toBe(carga);
  });

  it('no da ningún salto mientras la fila está abierta', () => {
    for (let ns = 0; ns < REPOSA - 0.02; ns += 0.01) {
      const [antes, despues] = [en(ns), en(ns + 0.01)];
      expect(Math.abs(despues.desvio - antes.desvio)).toBeLessThan(0.003);
      expect(Math.abs(despues.carga - antes.carga)).toBeLessThan(0.006);
    }
  });

  it('tiene el primer dato en los contactos a los 27,5 ns y el octavo hasta los 32,5', () => {
    expect([27.49, 27.5, 28.2, 31.9, 32.49, 32.5].map((ns) => en(ns).dato)).toEqual([null, 0, 1, 7, 7, null]);
    const dos = programar([ABRIR, LEER, LEER]);
    expect([32.49, 32.5, 37.49, 37.5].map((ns) => estadoDelBanco(dos, ns).dato)).toEqual([7, 0, 7, null]);
  });
});
