import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { z } from 'zod';
import { BASES } from './estado.ts';
import type { Tipo } from './estado.ts';
import { contesta, dondeMira, escribir, FORMAS, pelado, QUITA, sinLoDeFuera } from './tipos.ts';

const { pasos } = z
  .object({ pasos: z.array(z.object({ id: z.string(), salida: z.string() })) })
  .parse(
    JSON.parse(readFileSync('ejemplos/traits-y-sfinae/consultas-del-instrumento/resultados.json', 'utf8')),
  );

/** En el programa se pregunta en este orden. */
const EN_EL_PROGRAMA = [
  'is_const',
  'is_pointer',
  'is_reference',
  'is_class',
  'is_integral',
  'is_arithmetic',
  'is_same',
  'is_copy_constructible',
] as const;

describe.each(['gcc', 'clang'])('con %s', (paso) => {
  const renglones =
    pasos
      .find(({ id }) => id === paso)
      ?.salida.trimEnd()
      .split('\n') ?? [];

  it('los 56 tipos contestan lo mismo a las ocho preguntas', () => {
    const nuestros = BASES.flatMap((base) =>
      FORMAS.map(({ capas }) => {
        const tipo: Tipo = { base, capas };
        return `${escribir(tipo)}: ${EN_EL_PROGRAMA.map((rasgo) => (contesta(rasgo, tipo) ? 1 : 0)).join('')}`;
      }),
    );
    expect(nuestros).toEqual(renglones.filter((renglon) => !renglon.startsWith('remove')));
  });

  it('al quitar lo de fuera queda lo mismo', () => {
    const nuestros = FORMAS.flatMap(({ capas }) => {
      const tipo: Tipo = { base: 'int', capas };
      const [capa] = tipo.capas;
      return capa === undefined
        ? []
        : [`${QUITA[capa]}<${escribir(tipo)}> -> ${escribir(sinLoDeFuera(tipo))}: si`];
    });
    expect(nuestros).toEqual(renglones.filter((renglon) => renglon.startsWith('remove')));
  });
});

describe('las capas', () => {
  it('se escriben al revés de como se leen', () => {
    expect(escribir({ base: 'int', capas: ['puntero', 'const'] })).toBe('int const*');
    expect(escribir({ base: 'int', capas: ['const', 'puntero'] })).toBe('int* const');
  });

  it('se quitan de una en una hasta la base', () => {
    expect(pelado({ base: 'string', capas: ['referencia', 'const'] }).map(escribir)).toEqual([
      'string const&',
      'string const',
      'string',
    ]);
  });

  it('un `const` por fuera se lo saltan todas menos tres', () => {
    const tipo: Tipo = { base: 'int', capas: ['const', 'puntero'] };
    expect(EN_EL_PROGRAMA.filter((rasgo) => dondeMira(rasgo, tipo) === 0)).toEqual([
      'is_const',
      'is_reference',
      'is_same',
    ]);
  });
});
