import { fc, test } from '@fast-check/vitest';
import { describe, expect } from 'vitest';
import type { Elemento } from '#dominio/conexiones/conexiones.ts';
import { codificarNombrados, decodificarNombrados } from './formato.ts';
import type { Nombrado } from './nombrados.ts';

/** Textos con todo lo que puede romper un formato: comillas, barras, saltos de línea, tildes, «», comas. */
const texto = fc.string({ unit: fc.constantFrom(...Array.from('aáB "\\\n\t«»·#:/,ñ€0- ')), maxLength: 10 });

/**
 * Entradas que tientan a cada atajo del formato: identificadores que salen del título o casi, padres
 * compartidos, contextos que se repiten y datos que coinciden con el contexto o se le parecen.
 */
const entrada = fc
  .record({
    clase: fc.constantFrom('termino', 'seccion', 'pieza'),
    padre: fc.constantFrom('', 'cap#', 'lam-x#', 'a#b#'),
    forma: fc.constantFrom('libre', 'titular', 'identificador'),
    libre: texto,
    titulo: texto,
    contexto: fc.oneof(texto, fc.constantFrom('Lámina', 'Ana, Luis, 1999', '')),
    alias: fc.array(texto, { maxLength: 2 }),
    datos: fc.option(fc.array(texto, { maxLength: 3 })),
  })
  .map(({ clase, padre, forma, libre, titulo, contexto, alias, datos }) => {
    const local = {
      libre,
      titular: titulo.toLowerCase().replaceAll(' ', '-'),
      identificador: titulo
        .normalize('NFKD')
        .replace(/\p{M}/gu, '')
        .toLowerCase()
        .replace(/[^a-z0-9]+/gu, '-'),
    }[forma];
    const elemento: Elemento = `${clase}:${padre}${local}`;
    return { elemento, titulo, contexto, alias, datos: datos ?? contexto.split(', ') };
  });

const listaDeNombrados = fc
  .array(entrada, { maxLength: 14 })
  .chain((entradas) =>
    fc.tuple(
      ...entradas.map((una) =>
        fc
          .subarray(entradas.map(({ elemento }) => elemento))
          .map((explica): Nombrado => ({ ...una, explica })),
      ),
    ),
  );

describe('leyes del formato', () => {
  test.prop([listaDeNombrados])('lo que se escribe se lee igual, en el mismo orden', (nombrados) => {
    expect(decodificarNombrados(codificarNombrados(nombrados))).toEqual(nombrados);
  });
});
