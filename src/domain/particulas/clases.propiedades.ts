import { fc, test } from '@fast-check/vitest';
import { describe, expect } from 'vitest';
import {
  avanzarConClases,
  avanzarPorClases,
  crearCajaConClases,
  CUATRO_CLASES,
  huellaConClases,
} from './clases.ts';
import { avanzarPasos, crearEstadoInicial, huellaCanonico, repetir } from './modelo.ts';

const cuantas = fc.integer({ min: 1, max: 60 });
const pasos = fc.integer({ min: 0, max: 8 });
const semilla = fc.integer({ min: 0, max: 2 ** 32 - 1 });

describe('las partículas con clase', () => {
  test.prop([cuantas, pasos, semilla])('solo con chispas, tienen la huella del modelo', (n, k, s) => {
    const chispas = crearCajaConClases({ cuantas: n, semilla: s, clases: ['chispa'], conFuerzas: true });
    expect(huellaConClases(chispas, k)).toBe(
      huellaCanonico(avanzarPasos(crearEstadoInicial(n, s), k).particulas),
    );
  });

  test.prop([cuantas, pasos, semilla, fc.boolean()])(
    'mover clase por clase da los mismos bits, y en el mismo orden, que mover una por una',
    (n, k, s, conFuerzas) => {
      const caja = crearCajaConClases({ cuantas: n, semilla: s, clases: CUATRO_CLASES, conFuerzas });
      expect(repetir(caja, k, avanzarPorClases)).toEqual(repetir(caja, k, avanzarConClases));
    },
  );

  test.prop([cuantas, pasos, semilla, fc.boolean()])('ninguna se sale de la caja', (n, k, s, conFuerzas) => {
    const caja = crearCajaConClases({ cuantas: n, semilla: s, clases: CUATRO_CLASES, conFuerzas });
    for (const { x, y } of repetir(caja, k, avanzarConClases).particulas) {
      expect(Math.min(x, y)).toBeGreaterThanOrEqual(0);
      expect(Math.max(x, y)).toBeLessThanOrEqual(caja.lado);
    }
  });
});
