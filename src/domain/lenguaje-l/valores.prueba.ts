import { describe, expect, it } from 'vitest';
import { escribirNum, mismoValor, mostrarValor, type Valor } from './valores.ts';

const estructura = (numero: number, nombre: string, ...campos: readonly Valor[]): Valor => ({
  clase: 'estructura',
  numero,
  nombre,
  campos,
});
const clausura = (nombre: string, ...celdas: readonly number[]): Valor => ({
  clase: 'clausura',
  funcion: 7,
  nombre,
  celdas,
});
const RAIZ: Valor = { clase: 'nativa', nombre: 'raiz' };

describe('un valor en la pantalla', () => {
  it.each<readonly [Valor, string]>([
    [null, 'nada'],
    [-3n, '-3'],
    [true, 'cierto'],
    [false, 'falso'],
    ['dice "sí"', String.raw`"dice \"sí\""`],
    [2, '2.0'],
    [-2, '-2.0'],
    [0, '0.0'],
    [-0, '-0.0'],
    [2.5, '2.5'],
    [1e21, '1e+21'],
    [NaN, 'nan'],
    [Infinity, 'inf'],
    [-Infinity, '-inf'],
    [clausura('doble'), 'fn doble'],
    [clausura('', 1, 2), 'fn'],
    [RAIZ, 'fn raiz'],
    [estructura(0, 'Punto', 1, 2.5), 'Punto { 1.0, 2.5 }'],
    [
      estructura(1, 'Caja', 'a', estructura(0, 'Punto', -0, 3), RAIZ),
      'Caja { "a", Punto { -0.0, 3.0 }, fn raiz }',
    ],
  ])('%o se enseña como %s', (valor, escrito) => {
    expect(mostrarValor(valor)).toBe(escrito);
  });

  it('dice que sigue aunque lo que cabe acabe justo donde empieza otro campo', () => {
    const justo = 'a'.repeat(200 - 'S { ""'.length);
    expect(mostrarValor(estructura(0, 'S', justo, 1n))).toBe(`S { "${justo}…`);
  });

  it('`texto` escribe un `Num` sin el punto que le pone el instrumento', () => {
    expect([2, -0, NaN, Infinity, -Infinity].map(escribirNum)).toEqual(['2', '0', 'nan', 'inf', '-inf']);
  });
});

describe('dos valores son el mismo', () => {
  const PUNTO = estructura(0, 'Punto', 1, 2);
  it.each<readonly [Valor, Valor]>([
    [NaN, NaN],
    [3n, 3n],
    ['a', 'a'],
    [null, null],
    [RAIZ, { clase: 'nativa', nombre: 'raiz' }],
    [clausura('f'), clausura('f')],
    [PUNTO, estructura(0, 'Punto', 1, 2)],
    [estructura(1, 'Vacía'), estructura(1, 'Vacía')],
    [estructura(1, 'Caja', PUNTO, NaN), estructura(1, 'Caja', estructura(0, 'Punto', 1, 2), NaN)],
  ])('%o y %o', (uno, otro) => {
    expect(mismoValor(uno, otro)).toBe(true);
    expect(mismoValor(otro, uno)).toBe(true);
  });

  it.each<readonly [string, Valor, Valor]>([
    ['el signo del cero', 0, -0],
    ['el tipo', 1, 1n],
    ['no ser nada', null, PUNTO],
    ['la nativa', RAIZ, { clase: 'nativa', nombre: 'suelo' }],
    ['ser del programa', RAIZ, clausura('raiz')],
    ['la función', clausura('f'), clausura('g')],
    ['ser una función', PUNTO, clausura('Punto')],
    ['la estructura', PUNTO, estructura(1, 'Punto', 1, 2)],
    ['un campo', PUNTO, estructura(0, 'Punto', 1, 3)],
    ['el signo de un campo', estructura(0, 'P', 0), estructura(0, 'P', -0)],
    ['un campo de más', PUNTO, estructura(0, 'Punto', 1, 2, null)],
  ])('no lo son si cambia %s', (_, uno, otro) => {
    expect(mismoValor(uno, otro)).toBe(false);
    expect(mismoValor(otro, uno)).toBe(false);
  });
});
