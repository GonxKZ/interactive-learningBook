import { expect, test } from 'vitest';
import { mesaDelRadix } from '#dominio/instrumentos/ins-radix-por-pasadas/instrumento.ts';
import type { Estado } from '#dominio/instrumentos/ins-radix-por-pasadas/motor.ts';
import { bajan, salen, trazo } from './hilos.ts';

const { motor } = mesaDelRadix;
const inicio = motor.iniciar({ numeros: [418, 73, 905, 436], cifras: [0, 1, 2], desdeElPrimero: true });
const tras = (pasos: number): Estado => {
  let estado = inicio;
  for (let veces = 0; veces < pasos; veces++) ({ estado } = motor.reducir(estado, { tipo: 'paso' }));
  return estado;
};

test('antes de contar no hay hilos', () => {
  expect([bajan(inicio), salen(inicio)]).toEqual([[], []]);
});

test('al contar baja cada ficha al contador de su cifra', () => {
  expect(bajan(tras(1))).toEqual([
    { de: 0.125, a: 0.85 },
    { de: 0.375, a: 0.35 },
    { de: 0.625, a: 0.55 },
    { de: 0.875, a: 0.65 },
  ]);
  expect(salen(tras(1))).toEqual([]);
});

test('al colocar baja la que toca, y del contador sale a la casilla que dice', () => {
  // El 418 acaba en 8. Por delante van el 3, el 5 y el 6, así que su casilla es la última.
  expect(bajan(tras(2))).toEqual([{ de: 0.125, a: 0.85 }]);
  expect(salen(tras(2))).toEqual([{ de: 0.85, a: 0.875 }]);
});

test('al acabar tampoco hay', () => {
  const fin = tras(18);
  expect([fin.fase, bajan(fin), salen(fin)]).toEqual(['fin', [], []]);
});

test('el hilo sale y llega en vertical', () => {
  expect(trazo({ de: 0.25, a: 0.75 })).toBe('M0.25 0C0.25 0.6 0.75 0.4 0.75 1');
});
