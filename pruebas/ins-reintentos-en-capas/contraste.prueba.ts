/** Lo que llega a la base de datos, contra lo que imprime `capas.py`, y la primera cuenta del ejercicio. */
import { readFileSync } from 'node:fs';
import { expect, it } from 'vitest';
import { enLaBase } from '#dominio/instrumentos/ins-reintentos-en-capas/capas.ts';

const RESULTADOS = readFileSync(
  'ejemplos/resiliencia-entre-servicios/capas/resultados.json',
  'utf8',
).replaceAll('\\n', '\n');
const CAPITULO = readFileSync('contenido/v7/resiliencia-entre-servicios.mdx', 'utf8');
const conTres = (capas: number): readonly number[] => Array.from({ length: capas }, () => 3);

it('con tres intentos en cada una, de una a cinco capas', () => {
  const filas = [...RESULTADOS.matchAll(/^ {4}(\d) +(\d+)$/gmu)];
  expect(filas).toHaveLength(5);
  for (const [, capas, cuantas] of filas)
    expect(enLaBase({ intentos: conTres(Number(capas)), avisa: false })).toBe(Number(cuantas));
});

it.each([
  ['solo insiste la de arriba', { intentos: [3, 1, 1, 1, 1], avisa: false }],
  ['solo insiste la de abajo', { intentos: [1, 1, 1, 1, 3], avisa: false }],
  ['insisten todas, y la de abajo avisa', { intentos: conTres(5), avisa: true }],
])('%s', (que, pila) => {
  const [, cuantas] = new RegExp(`${que}: (\\d+)`, 'u').exec(RESULTADOS) ?? [];
  expect(enLaBase(pila)).toBe(Number(cuantas));
});

it('las del ejercicio: 16 con cuatro servicios y dos intentos, y 8 al quitar uno', () => {
  expect(CAPITULO).toContain('Sin tope, dos por dos por dos por dos, 16.');
  expect(CAPITULO).toContain('la primera cuenta baja a la mitad, a 8.');
  expect(enLaBase({ intentos: [2, 2, 2, 2], avisa: false })).toBe(16);
  expect(enLaBase({ intentos: [2, 2, 2], avisa: false })).toBe(8);
});
