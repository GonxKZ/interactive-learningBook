import { fc, test } from '@fast-check/vitest';
import { describe, expect } from 'vitest';
import { avanzarBufer, crearBufer, particulasDelBufer } from './bufer.ts';
import { avanzar, crearEstadoInicial, type EstadoCaja } from './modelo.ts';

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

  // En una partida muy larga, la caja se calienta y alguna acaba yendo más deprisa de lo que admite un
  // solo rebote. El programa en C y `modelo.ts` siguen contándola en la celda de la pared.
  test.prop([
    fc.integer({ min: 1, max: 20 }),
    fc.integer({ min: 0, max: 2 ** 32 - 1 }),
    fc.integer({ min: 1, max: 4096 }),
  ])('también cuando van tan deprisa que se salen de la caja', (cuantas, semilla, prisa) => {
    const tranquila = crearEstadoInicial(cuantas, semilla);
    const particulas = tranquila.particulas.map((p) => ({
      ...p,
      vx: Math.fround(p.vx * prisa),
      vy: Math.fround(p.vy * prisa),
    }));
    let caja: EstadoCaja = { ...tranquila, particulas };
    const bufer = crearBufer(caja);
    for (let k = 1; k <= 4; k += 1) {
      caja = avanzar(caja);
      avanzarBufer(bufer);
      expect(particulasDelBufer(bufer)).toEqual(caja.particulas);
    }
  });
});
