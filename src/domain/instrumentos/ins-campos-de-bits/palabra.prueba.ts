import { describe, expect, test } from 'vitest';
import { bytesDe, colocar, leer, repartir, vaciar } from './palabra.ts';
import type { CampoPuesto } from './palabra.ts';

const DATO = [
  { nombre: 'x', ancho: 3 },
  { nombre: 'y', ancho: 5 },
  { nombre: 'z', ancho: 1 },
];

function campo(nombre: string): CampoPuesto {
  const encontrado = repartir(DATO).find((candidato) => candidato.nombre === nombre);
  if (encontrado === undefined) throw new Error(`no hay ningún campo ${nombre}`);
  return encontrado;
}

describe('repartir los campos', () => {
  test('el primero va en los bits de menos peso y los demás, detrás', () => {
    expect(repartir(DATO)).toEqual([
      { nombre: 'x', ancho: 3, palabra: 0, desde: 0 },
      { nombre: 'y', ancho: 5, palabra: 0, desde: 3 },
      { nombre: 'z', ancho: 1, palabra: 0, desde: 8 },
    ]);
  });

  test('el que no cabe en lo que queda empieza en la palabra siguiente', () => {
    expect(
      repartir([
        { nombre: 'largo', ancho: 30 },
        { nombre: 'clase', ancho: 4 },
      ]).map(({ palabra, desde }) => [palabra, desde]),
    ).toEqual([
      [0, 0],
      [1, 0],
    ]);
  });

  test('dos campos que suman 32 bits caben juntos', () => {
    expect(
      repartir([
        { nombre: 'par', ancho: 1 },
        { nombre: 'vueltas', ancho: 31 },
      ]).map(({ palabra }) => palabra),
    ).toEqual([0, 0]);
  });

  test('uno de cero bits no guarda nada y cierra la palabra', () => {
    expect(
      repartir([
        { nombre: 'par', ancho: 1 },
        { nombre: '', ancho: 0 },
        { nombre: 'vueltas', ancho: 31 },
      ]),
    ).toEqual([
      { nombre: 'par', ancho: 1, palabra: 0, desde: 0 },
      { nombre: 'vueltas', ancho: 31, palabra: 1, desde: 0 },
    ]);
  });

  test('uno de cero bits al principio de una palabra no gasta otra', () => {
    expect(
      repartir([
        { nombre: '', ancho: 0 },
        { nombre: 'a', ancho: 32 },
        { nombre: '', ancho: 0 },
        { nombre: 'b', ancho: 1 },
      ]).map(({ palabra }) => palabra),
    ).toEqual([0, 1]);
  });
});

describe('leer y escribir un campo', () => {
  const palabra = 0x18d;

  test('se lee lo que hay en sus bits y nada más', () => {
    expect(['x', 'y', 'z'].map((nombre) => leer(palabra, campo(nombre)))).toEqual([5, 17, 1]);
  });

  test('vaciar pone a cero los suyos y deja los demás', () => {
    expect(vaciar(palabra, campo('y'))).toBe(0b1_0000_0101);
  });

  test('colocar pone el valor en su sitio', () => {
    expect(colocar(vaciar(palabra, campo('y')), campo('y'), 9)).toBe(0b1_0100_1101);
  });

  test('funciona con el bit de más peso, sin números negativos', () => {
    const todo = { nombre: 'todo', ancho: 32, palabra: 0, desde: 0 };
    const signo = { nombre: 'signo', ancho: 1, palabra: 0, desde: 31 };
    expect(leer(0xffff_ffff, todo)).toBe(0xffff_ffff);
    expect(leer(0xffff_ffff, signo)).toBe(1);
    expect(colocar(0, signo, 1)).toBe(0x8000_0000);
    expect(vaciar(0xffff_ffff, signo)).toBe(0x7fff_ffff);
  });
});

test('en la memoria, el byte de menos peso va delante', () => {
  expect(bytesDe([0x18d, 1])).toEqual([0x8d, 1, 0, 0, 1, 0, 0, 0]);
});
