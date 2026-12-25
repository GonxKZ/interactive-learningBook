import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { z } from 'zod';
import type { Lenguaje, Tipo } from './estado.ts';
import { TIPOS } from './estado.ts';
import { compila, escribir, veredicto } from './reglas.ts';

const PAREJAS = TIPOS.flatMap((de) => TIPOS.map((a) => [de, a] as const));
const queCompilan = (lenguaje: Lenguaje): readonly (readonly [Tipo, Tipo])[] =>
  PAREJAS.filter(([de, a]) => compila(veredicto(de, a, lenguaje)));

describe('la tabla', () => {
  it('en C++ compilan ocho de las dieciséis, y en C, seis', () => {
    expect(queCompilan('cpp')).toHaveLength(8);
    expect(queCompilan('c')).toHaveLength(6);
  });

  it('las dos que solo compilan en C++ cierran la letra con el puntero de en medio ya cerrado', () => {
    const enC = new Set(queCompilan('c').map(String));
    expect(queCompilan('cpp').filter((pareja) => !enC.has(String(pareja)))).toEqual([
      ['abierto', 'cerrado'],
      ['medio', 'cerrado'],
    ]);
  });

  it('cada una de las que no compilan tiene su motivo', () => {
    expect(veredicto('letra', 'abierto', 'cpp')).toBe('pierde-la-letra');
    expect(veredicto('medio', 'abierto', 'cpp')).toBe('pierde-el-medio');
    expect(veredicto('medio', 'letra', 'cpp')).toBe('pierde-el-medio');
    expect(veredicto('abierto', 'letra', 'cpp')).toBe('deja-un-hueco');
    expect(veredicto('abierto', 'cerrado', 'c')).toBe('no-en-c');
  });
});

const grabado = z
  .object({ pasos: z.array(z.object({ id: z.string(), salida: z.string() })) })
  .parse(JSON.parse(readFileSync('ejemplos/type-id-y-const/tabla-entera/resultados.json', 'utf8')));

describe('comparada con los compiladores', () => {
  it.each([
    ['cpp-gcc', 'cpp'],
    ['cpp-clang', 'cpp'],
    ['c-gcc', 'c'],
    ['c-clang', 'c'],
  ] as const)('dice lo mismo que %s', (paso, lenguaje) => {
    const salida = grabado.pasos
      .find(({ id }) => id === paso)
      ?.salida.trimEnd()
      .split('\n');
    expect(salida).toEqual(
      PAREJAS.map(
        ([de, a]) =>
          `${escribir(de)} -> ${escribir(a)}: ${compila(veredicto(de, a, lenguaje)) ? 'sí' : 'no'}`,
      ),
    );
  });
});
