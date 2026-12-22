import { fc, test } from '@fast-check/vitest';
import { describe, expect } from 'vitest';
import { claseDe } from '#dominio/conexiones/conexiones.ts';
import type { Elemento } from '#dominio/conexiones/conexiones.ts';
import { nombradosDe } from './_pruebas/leer-nombrados.ts';
import { PARTES_DEL_INDICE, escribirIndice, leerIndice, parteDe } from './formato.ts';
import type { Nombrado } from './nombrados.ts';

/** Textos con todo lo que puede romper un formato: comillas, barras, tildes, «», comas, signos pegados. */
const texto = fc.oneof(
  fc.string({ unit: fc.constantFrom(...Array.from('aáBß "\\\t«»·#:/,ñ€0-+’_ ')), maxLength: 10 }),
  fc
    .array(
      fc.constantFrom(
        'TLB',
        'Lamport',
        'lamport',
        'de',
        'De',
        'the',
        'C++20',
        'C#',
        'página',
        'Página',
        'McKenney',
        '2·8',
      ),
    )
    .map((palabras) => palabras.join(' ')),
);

/**
 * Entradas que tientan a cada atajo del formato: identificadores que salen del título o casi, padres
 * compartidos, contextos que se repiten y datos que coinciden con el contexto o se le parecen.
 */
const entrada = fc
  .record({
    clase: fc.constantFrom('termino', 'lamina', 'capitulo', 'seccion', 'pieza', 'recurso'),
    padre: fc.constantFrom('', '', 'lamport#', 'lam-x#', 'a#b#'),
    forma: fc.constantFrom('libre', 'titular', 'identificador', 'primeras'),
    libre: texto,
    titulo: texto,
    contexto: fc.oneof(texto, fc.constantFrom('Lámina', 'Ana, Luis, 1999', '')),
    /** Un contexto que nombra algo de la propia entrada, como «Término, en inglés cache line». */
    nombra: fc.constantFrom('nada', 'alias', 'datos'),
    alias: fc.array(texto, { maxLength: 2 }),
    datos: fc.option(fc.array(texto, { maxLength: 3 })),
  })
  .map(({ clase, padre, forma, libre, titulo, contexto, nombra, alias, datos }) => {
    const local = {
      libre,
      titular: titulo.toLowerCase().replaceAll(' ', '-'),
      identificador: titulo
        .normalize('NFKD')
        .replace(/\p{M}/gu, '')
        .toLowerCase()
        .replace(/[^a-z0-9]+/gu, '-'),
      primeras: titulo.toLowerCase().split(' ').slice(0, 2).join('-'),
    }[forma];
    const elemento: Elemento = `${clase}:${padre}${local}`;
    const suyos = datos ?? contexto.split(', ');
    const nombrado = { nada: '', alias: alias[0] ?? '', datos: suyos.join(', ') }[nombra];
    return { elemento, titulo, contexto: `${contexto}${nombrado}`, alias, datos: suyos };
  });

const listaDeNombrados = fc
  .uniqueArray(entrada, { maxLength: 14, selector: ({ elemento }) => elemento })
  .chain((entradas) =>
    fc.tuple(
      ...entradas.map((una) =>
        fc
          .subarray(entradas.map(({ elemento }) => elemento))
          .map((explica): Nombrado => ({ ...una, explica })),
      ),
    ),
  );

/** Las explicaciones solo pueden señalar a lo que va en su misma parte o en una anterior. */
const señalables = (nombrados: readonly Nombrado[]): readonly Nombrado[] =>
  nombrados.map((nombrado) => ({
    ...nombrado,
    explica: nombrado.explica.filter((otro) => parteDe(claseDe(otro)) <= parteDe(claseDe(nombrado.elemento))),
  }));

const enPartes = (nombrados: readonly Nombrado[], cuantas: number): readonly Nombrado[] =>
  Array.from({ length: cuantas }, (_, cual) =>
    nombrados.filter(({ elemento }) => parteDe(claseDe(elemento)) === cual),
  ).flat();

describe('leyes del formato', () => {
  test.prop([listaDeNombrados, fc.integer({ min: 0, max: PARTES_DEL_INDICE })])(
    'con las partes que hayan llegado se lee lo mismo que se escribió en ellas, en su orden',
    (generados, cuantas) => {
      const nombrados = señalables(generados);
      const partes = escribirIndice(nombrados).slice(0, cuantas);
      expect(nombradosDe(leerIndice(partes))).toEqual(enPartes(nombrados, cuantas));
    },
  );
});
