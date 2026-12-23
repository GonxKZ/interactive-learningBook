import { readFile } from 'node:fs/promises';
import { describe, expect, it } from 'vitest';
import { disponer, juzgar } from '#dominio/instrumentos/ins-memoria-que-pide-function/lambda.ts';
import type { Caja, Captura } from '#dominio/instrumentos/ins-memoria-que-pide-function/lambda.ts';
import { LISTAS, esquemaDeGrabacion, tiposDe } from './observado.ts';

const { compiladores } = esquemaDeGrabacion.parse(
  JSON.parse(await readFile(new URL('grabacion.json', import.meta.url), 'utf8')),
);

const PETICIONES = {
  'en-el-hueco': 0,
  'en-el-monton': 1,
  'donde-estaba': 0,
  'en-ningun-sitio': null,
} as const;
const pide = (lista: readonly Captura[], caja: Caja): number | null =>
  PETICIONES[juzgar(lista, caja).destino];

describe.each(compiladores)('$nombre', ({ filas }) => {
  it('se le ha preguntado por todas las lambdas de hasta tres capturas', () => {
    expect(LISTAS).toHaveLength(1 + 6 + 6 ** 2 + 6 ** 3);
    expect(filas).toHaveLength(LISTAS.length);
  });

  it('dice lo mismo que el modelo de lo que mide cada una y de lo que pide cada caja', () => {
    const observado = filas.map((fila, lugar) => [tiposDe(LISTAS[lugar] ?? []), ...fila]);
    const calculado = LISTAS.map((lista) => [
      tiposDe(lista),
      disponer(lista).bytes,
      pide(lista, 'function'),
      pide(lista, 'solo-mover'),
    ]);
    expect(calculado).toEqual(observado);
  });
});
