import { fc, test } from '@fast-check/vitest';
import { describe, expect } from 'vitest';
import type { Caja, Particula } from './caja.ts';
import { buscarCiclo, darPaso, dibujar, juntas, normalizar } from './caja.ts';

const cajas: fc.Arbitrary<Caja> = fc.integer({ min: 2, max: 10 }).chain((ancho) =>
  fc
    .array(fc.record({ x: fc.integer({ min: 0, max: ancho - 1 }), v: fc.constantFrom<1 | -1>(1, -1) }), {
      minLength: 1,
      maxLength: 4,
    })
    .map((lista) => ({
      ancho,
      particulas: lista.map(({ x, v }, i): Particula => ({ nombre: 'ABCD'.charAt(i), x, v })),
    })),
);

const tras = (caja: Caja, pasos: number): Caja => {
  let actual = caja;
  for (let i = 0; i < pasos; i += 1) actual = darPaso(actual, true);
  return actual;
};

describe('leyes de la caja', () => {
  test.prop([cajas, fc.nat(60)])('nadie sale de la caja ni desaparece', (caja, pasos) => {
    const { particulas } = tras(caja, pasos);
    expect(particulas.map(({ nombre }) => nombre)).toEqual(caja.particulas.map(({ nombre }) => nombre));
    expect(particulas.every(({ x }) => Number.isInteger(x) && x >= 0 && x < caja.ancho)).toBe(true);
  });

  test.prop([cajas])('cada paso mueve a todas exactamente una casilla', (caja) => {
    const despues = darPaso(caja, true).particulas;
    expect(despues.map(({ x }, i) => Math.abs(x - (caja.particulas[i]?.x ?? Number.NaN)))).toEqual(
      caja.particulas.map(() => 1),
    );
  });

  test.prop([cajas, fc.nat(60)])(
    'dos que empiezan en bandos contrarios no se juntan nunca',
    (caja, pasos) => {
      const bando = new Map(caja.particulas.map(({ nombre, x }) => [nombre, x % 2]));
      for (const { nombres } of juntas(tras(caja, pasos))) {
        expect(new Set(nombres.map((nombre) => bando.get(nombre))).size).toBe(1);
      }
    },
  );

  test.prop([cajas])('el ciclo que encuentra es un ciclo, y no hay otro más corto', (caja) => {
    const { empiezaEn, periodo } = buscarCiclo(caja);
    const vuelta = tras(caja, empiezaEn);
    expect(tras(vuelta, periodo)).toEqual(vuelta);
    for (let menos = 1; menos < periodo; menos += 1) expect(tras(vuelta, menos)).not.toEqual(vuelta);
    if (empiezaEn > 0) {
      const antes = tras(caja, empiezaEn - 1);
      expect(tras(antes, periodo)).not.toEqual(antes);
    }
  });

  test.prop([cajas])('el dibujo tiene una letra por casilla y nunca más letras que partículas', (caja) => {
    const dibujo = dibujar(caja);
    expect(dibujo).toHaveLength(caja.ancho);
    const ocupadas = dibujo.replaceAll('.', '').length;
    const repetidas = juntas(caja).reduce((suma, { nombres }) => suma + nombres.length - 1, 0);
    expect(ocupadas).toBe(caja.particulas.length - repetidas);
  });

  test.prop([fc.integer(), fc.array(fc.double(), { maxLength: 8 })])(
    'normalizar da siempre una caja que se puede mover, y a la segunda no cambia nada',
    (ancho, posiciones) => {
      const caja = normalizar({
        ancho,
        particulas: posiciones.map((x, i): Particula => ({ nombre: `P${i}`, x, v: 1 })),
      });
      expect(normalizar(caja)).toEqual(caja);
      expect(caja.particulas.every(({ x }) => x >= 0 && x < caja.ancho)).toBe(true);
    },
  );
});
