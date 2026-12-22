import { fc, test } from '@fast-check/vitest';
import { describe, expect } from 'vitest';
import { DATOS, HITO_ABIERTO } from './_pruebas/datos.ts';
import type { AristaOriginal, DatosOriginales, HitoOriginal } from './original.ts';
import { componer, corregirTextos } from './textos.ts';
import type { CorreccionDeContenido } from './textos.ts';

const frase = fc.stringMatching(/^[a-zñáéíóú]{1,12}( [a-zñáéíóú]{1,12}){0,3}$/u);

/** Una lista por tema: hitos en fila, cada uno unido al siguiente por un vínculo compuesto con sus textos. */
const lista = fc
  .record({
    arco: frase,
    pasos: fc.array(fc.tuple(frase, frase, fc.boolean()), { minLength: 2, maxLength: 8 }),
  })
  .map(({ arco, pasos }) => {
    const hitos = pasos.map(([limite, mecanismo], i): HitoOriginal => ({
      ...HITO_ABIERTO,
      id: `ms-${1990 + i}-paso`,
      evolutionary_arc: arco,
      new_limit_or_cost: limite,
      mechanism_or_pattern: mecanismo,
    }));
    const vinculos = hitos.slice(1).flatMap((destino, i): { arista: AristaOriginal; vecinos: boolean }[] => {
      const origen = hitos[i];
      if (origen === undefined) return [];
      const arista: AristaOriginal = {
        id: `e-${100 + i}`,
        source: origen.id,
        source_type: 'milestone',
        target: destino.id,
        target_type: 'milestone',
        type: 'problem_to_solution',
        rationale: componer(arco, origen.new_limit_or_cost, destino.mechanism_or_pattern),
      };
      return [{ arista, vecinos: pasos[i]?.[2] ?? false }];
    });
    return { arco, hitos, vinculos };
  });

describe('los vínculos de una lista por temas', () => {
  test.prop([lista])(
    'solo cambian los que la tabla llama vecinos, y de ellos no queda ninguna causa',
    (caso) => {
      const datos: DatosOriginales = {
        ...DATOS,
        hitos: caso.hitos,
        aristas: caso.vinculos.map(({ arista }) => arista),
      };
      const filas = caso.vinculos.flatMap(({ arista, vecinos }): CorreccionDeContenido[] =>
        vecinos
          ? [
              {
                id: arista.id,
                campo: 'type',
                clase: 'contenido',
                dice: arista.type,
                debeDecir: 'related_topic',
                motivo: 'Van seguidos.',
                fuentes: [],
              },
            ]
          : [],
      );
      const { datos: corregidos, correcciones, problemas } = corregirTextos(datos, new Map(), filas);
      expect(problemas).toEqual([]);
      expect(corregidos.aristas).toEqual(
        caso.vinculos.map(({ arista, vecinos }) =>
          vecinos
            ? { ...arista, type: 'related_topic', rationale: `Van seguidos en la lista «${caso.arco}».` }
            : arista,
        ),
      );
      expect([...correcciones.keys()]).toEqual(filas.map(({ id }) => id));
    },
  );
});
