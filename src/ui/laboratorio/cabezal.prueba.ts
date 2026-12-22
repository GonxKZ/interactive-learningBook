import { fc, test } from '@fast-check/vitest';
import { describe, expect, it } from 'vitest';
import { Cabezal } from './cabezal.ts';

describe('la cabeza de la película', () => {
  it('sale de donde está y llega a donde le dicen, sin pasarse', () => {
    const cabezal = new Cabezal();
    cabezal.perseguir(3, 0);
    expect(cabezal.en(0)).toBe(0);
    expect(cabezal.quieto(16)).toBe(false);
    const recorrido = Array.from({ length: 60 }, (_, n) => cabezal.en(n * 16));
    recorrido.slice(1).forEach((posicion, n) => {
      expect(posicion).toBeGreaterThanOrEqual(recorrido[n] ?? 0);
    });
    expect(Math.max(...recorrido)).toBeLessThanOrEqual(3);
    expect(cabezal.quieto(3000)).toBe(true);
    expect(cabezal.en(3000)).toBe(3);
  });

  it('cambia de destino en marcha sin dar un salto ni frenar en seco', () => {
    const [cabezal, fiel] = [new Cabezal(), new Cabezal()];
    cabezal.perseguir(4, 0);
    fiel.perseguir(4, 0);
    const antes = fiel.en(200);
    const velocidad = fiel.en(200.1) - antes;
    cabezal.perseguir(8, 200);
    expect(cabezal.en(200)).toBeCloseTo(antes, 9);
    expect(cabezal.en(200.1) - antes).toBeCloseTo(velocidad, 3);
  });

  it('pedirle otra vez el mismo destino no la vuelve a lanzar', () => {
    const [uno, otro] = [new Cabezal(), new Cabezal()];
    uno.perseguir(1, 0);
    otro.perseguir(1, 0);
    otro.perseguir(1, 100);
    expect(otro.en(300)).toBeCloseTo(uno.en(300), 9);
  });

  it('se queda donde la dejan', () => {
    const cabezal = new Cabezal(2);
    cabezal.perseguir(9, 0);
    cabezal.fijar(4.25);
    expect(cabezal.en(500)).toBe(4.25);
    expect(cabezal.quieto(500)).toBe(true);
  });

  test.prop([fc.array(fc.integer({ min: 0, max: 1500 }), { minLength: 2, maxLength: 20 })])(
    'no da un paso atrás aunque le pregunten por una hora que ya pasó',
    (horas) => {
      const cabezal = new Cabezal();
      cabezal.perseguir(5, 0);
      const recorrido = horas.map((hora) => cabezal.en(hora));
      expect(recorrido).toEqual(recorrido.toSorted((uno, otro) => uno - otro));
    },
  );

  test.prop([
    fc.array(fc.tuple(fc.integer({ min: 0, max: 20 }), fc.integer({ min: 1, max: 400 })), {
      minLength: 1,
      maxLength: 8,
    }),
  ])('acaba siempre en el último destino', (ordenes) => {
    const cabezal = new Cabezal();
    let ahora = 0;
    for (const [destino, espera] of ordenes) {
      cabezal.perseguir(destino, ahora);
      ahora += espera;
    }
    expect(cabezal.en(ahora + 10_000)).toBe(ordenes.at(-1)?.[0]);
  });
});
