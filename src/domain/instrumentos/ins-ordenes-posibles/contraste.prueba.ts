/** Lo que dice el instrumento que hacen los compiladores, comparado con lo que hicieron. */
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { z } from 'zod';
import type { Edicion, IdExpresion } from './estado.ts';
import { EXPRESIONES } from './expresiones.ts';
import { COMPILADORES, MEDIDO } from './medido.ts';
import type { Compilador } from './medido.ts';
import { resultadosDe } from './ordenes.ts';

const grabado = z
  .object({ pasos: z.array(z.object({ id: z.enum(['cpp14', 'cpp17']), salida: z.string() })) })
  .parse(
    JSON.parse(readFileSync('ejemplos/orden-de-evaluacion/lineas-del-instrumento/resultados.json', 'utf8')),
  );

const ORDENES: Readonly<Record<Compilador, string>> = { gcc: 'g++', clang: 'clang++' };
const EDICIONES: readonly Edicion[] = ['cpp14', 'cpp17'];

/** «g++ puntos: 110» en un renglón de la edición que sea. */
function loQueDio(edicion: Edicion, compilador: Compilador, expresion: string): string | undefined {
  const empieza = `${ORDENES[compilador]} ${expresion}: `;
  const salida = grabado.pasos.find(({ id }) => id === edicion)?.salida ?? '';
  return salida
    .split('\n')
    .find((renglon) => renglon.startsWith(empieza))
    ?.slice(empieza.length);
}

const esExpresion = (id: string): id is IdExpresion => id in EXPRESIONES;
const TODAS = Object.keys(EXPRESIONES).filter(esExpresion);
const AMBOS = ['gcc', 'clang'] as const satisfies readonly Compilador[];

describe('lo que da cada compilador', () => {
  it.each(TODAS)('%s es lo que se grabó', (expresion) => {
    for (const edicion of EDICIONES) {
      for (const compilador of AMBOS) {
        expect(MEDIDO[expresion][edicion][compilador], `${compilador} ${edicion}`).toBe(
          loQueDio(edicion, compilador, expresion),
        );
      }
    }
  });

  it('es una de las respuestas que permite la norma, menos en los dos incrementos de GCC', () => {
    const fuera = TODAS.flatMap((expresion) =>
      EDICIONES.flatMap((edicion) => {
        const permitidas = resultadosDe({ expresion, edicion }).map(({ salida }) => salida);
        return AMBOS.filter((compilador) => !permitidas.includes(MEDIDO[expresion][edicion][compilador])).map(
          (compilador) => `${COMPILADORES[compilador]}, ${edicion}: ${expresion}`,
        );
      }),
    );
    expect(fuera).toEqual(['GCC 15.2, cpp17: dos-incrementos']);
  });
});
