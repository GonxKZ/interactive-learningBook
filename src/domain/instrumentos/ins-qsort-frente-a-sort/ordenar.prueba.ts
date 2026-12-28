import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { z } from 'zod';
import { LISTAS, NOMBRES_DE_LISTA } from './estado.ts';
import { comoDouble, CON_CINCO_MILLONES, estaEnOrden, ordenar } from './ordenar.ts';

const { pasos } = z
  .object({ pasos: z.array(z.object({ id: z.string(), salida: z.string() })) })
  .parse(
    JSON.parse(readFileSync('ejemplos/parametrizar/comparaciones-del-instrumento/resultados.json', 'utf8')),
  );
const renglones = (paso: string): readonly string[] =>
  pasos
    .find(({ id }) => id === paso)
    ?.salida.trimEnd()
    .split('\n') ?? [];

const SE_LLAMA = { qsort: 'qsort int', 'qsort-double': 'qsort double', sort: 'sort' } as const;

describe('ordenar', () => {
  it('compara las mismas parejas que las dos bibliotecas, y lo deja igual', () => {
    const nuestros = NOMBRES_DE_LISTA.flatMap((lista) =>
      (['qsort', 'qsort-double', 'sort'] as const).map((manera) => {
        const { parejas, final } = ordenar({ manera, lista });
        const sitios = parejas.map(({ uno, otro }) => ` ${uno}-${otro}`).join('');
        return `${SE_LLAMA[manera]}:${sitios} | ${final.join('')}`;
      }),
    );
    expect(nuestros).toEqual(renglones('trazar'));
  });

  it('la que lee dos notas las desordena aunque lleguen en orden', () => {
    expect(estaEnOrden(LISTAS['en-orden'])).toBe(true);
    expect(estaEnOrden(ordenar({ manera: 'qsort-double', lista: 'en-orden' }).final)).toBe(false);
  });
});

describe('leer dos notas como un `double`', () => {
  it('da un número diminuto, y manda la segunda', () => {
    expect(comoDouble(5, 3)).toBeCloseTo(0, 300);
    expect(comoDouble(9, 1)).toBeLessThan(comoDouble(1, 2));
  });
});

describe('con cinco millones de números', () => {
  it('`std::sort` compara más', () => {
    const contadas = renglones('contar').map((renglon) => Number(renglon.split(/\s+/u).at(-1)));
    expect(contadas).toEqual([CON_CINCO_MILLONES.qsort, CON_CINCO_MILLONES.sort]);
  });

  it.each(['quedan', 'quedan-clang'])('y su comparación ya no es una función (%s)', (paso) => {
    const funciones = renglones(paso).map((renglon) => renglon.replace(/^\w /u, ''));
    expect(funciones.some((funcion) => funcion.startsWith('por_entero('))).toBe(true);
    expect(funciones.some((funcion) => funcion.startsWith('Menor::'))).toBe(false);
  });
});
