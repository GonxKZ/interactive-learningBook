import { fc, test } from '@fast-check/vitest';
import { describe, expect } from 'vitest';
import { girar, RUEDA_QUIETA } from './rueda.ts';
import type { Rueda } from './rueda.ts';

describe('la inercia', () => {
  test.prop([
    fc.array(
      fc.record({
        espera: fc.integer({ min: 1, max: 140 }),
        queda: fc.double({ min: 0, max: 0.999, noNaN: true }),
      }),
      {
        maxLength: 200,
      },
    ),
    fc.double({ min: 4, max: 400, noNaN: true }),
  ])('que solo se apaga no pasa ninguna hoja más', (avisos, cima) => {
    let rueda: Rueda = girar(RUEDA_QUIETA, cima, 0);
    let [cuando, fuerza, pasan] = [0, cima, 0];
    for (const { espera, queda } of avisos) {
      cuando += espera;
      fuerza *= queda;
      const siguiente = girar(rueda, fuerza, cuando);
      pasan += Number(siguiente.pasa);
      rueda = siguiente;
    }
    expect(pasan).toBe(0);
  });
});
