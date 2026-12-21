import { fc, test } from '@fast-check/vitest';
import { describe, expect } from 'vitest';
import { avanzarBufer, crearBufer, particulasDelBufer } from './bufer.ts';
import { avanzar, crearEstadoInicial } from './modelo.ts';

describe('el modelo sobre memoria plana', () => {
  test.prop([
    fc.integer({ min: 1, max: 90 }),
    fc.integer({ min: 1, max: 8 }),
    fc.integer({ min: 0, max: 2 ** 32 - 1 }),
  ])(
    'después de cada paso tiene los mismos bits, y en el mismo orden, que el modelo',
    (cuantas, pasos, semilla) => {
      let caja = crearEstadoInicial(cuantas, semilla);
      const bufer = crearBufer(caja);
      for (let k = 1; k <= pasos; k += 1) {
        caja = avanzar(caja);
        avanzarBufer(bufer);
        expect(bufer.paso).toBe(k);
        expect(particulasDelBufer(bufer)).toEqual(caja.particulas);
      }
    },
  );
});
