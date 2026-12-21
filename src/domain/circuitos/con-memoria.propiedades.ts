import { fc, test } from '@fast-check/vitest';
import { describe, expect } from 'vitest';
import { anillo, asentar, estaQuieto, latch, enBits, enNumero, pasoDeNand, sumador } from './con-memoria.ts';
import type { Bits } from './con-memoria.ts';

describe('leyes de los circuitos con memoria', () => {
  test.prop([fc.integer({ min: 1, max: 9 }), fc.integer({ min: 0, max: 511 })])(
    'un anillo tiene un estado que se sostiene justo cuando sus inversores son pares',
    (inversores, estado) => {
      const red = anillo(inversores);
      const bits = Object.fromEntries(
        red.map(({ salida }, i) => [salida, Math.floor(estado / 2 ** i) % 2 === 1 ? 1 : 0] as const),
      );
      if (inversores % 2 === 1) expect(estaQuieto(red, bits)).toBe(false);
      const alternos = Object.fromEntries(red.map(({ salida }, i) => [salida, i % 2 === 0 ? 0 : 1] as const));
      expect(estaQuieto(red, alternos)).toBe(inversores % 2 === 0);
    },
  );

  test.prop([
    fc.array(fc.tuple(fc.integer({ min: 0, max: 1 }), fc.integer({ min: 0, max: 1 })), { maxLength: 20 }),
  ])('un latch al que se deja tiempo guarda el último dato que vio con permiso', (toques) => {
    const red = latch('', 'd', 'permiso');
    let bits: Bits = { pone: 1, quita: 1, q: 0, 'q-barra': 1, d: 0, permiso: 0 };
    let recordado = 0;
    for (const [dato, permiso] of toques) {
      // Primero cambia el dato y después el permiso, para no pisarlo en la frontera.
      for (const entrada of [{ d: dato === 1 ? 1 : 0 }, { permiso: permiso === 1 ? 1 : 0 }] as const) {
        bits = asentar(red, { ...bits, ...entrada }, 20) ?? bits;
        if (bits['permiso'] === 1) recordado = bits['d'] ?? 0;
      }
      expect(bits['q']).toBe(recordado);
      expect(bits['q-barra']).toBe(1 - recordado);
    }
  });

  test.prop([
    fc.integer({ min: 0, max: 255 }),
    fc.integer({ min: 0, max: 255 }),
    fc.integer({ min: 0, max: 255 }),
    fc.integer({ min: 0, max: 255 }),
  ])('el sumador de ocho cifras se asienta en 18 pasos como mucho, venga de donde venga', (a, b, a2, b2) => {
    const red = sumador(8, 'a', 'b', 'cero');
    const nada = Object.fromEntries(red.map(({ salida }) => [salida, 0] as const));
    const antes = asentar(red, { ...nada, ...enBits('a', 8, a), ...enBits('b', 8, b), cero: 0 }, 60);
    let bits: Bits = { ...antes, ...enBits('a', 8, a2), ...enBits('b', 8, b2) };
    for (let paso = 0; paso < 18; paso += 1) bits = pasoDeNand(red, bits);
    expect(enNumero('suma', 8, bits)).toBe((a2 + b2) % 256);
  });
});
