/** A quién se llama en cada situación de la lámina, contra lo que han hecho GCC y Clang con el mismo programa. */
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { z } from 'zod';
import { SITUACIONES } from '#contenido/laminas/lam-donde-busca-el-compilador/situaciones.ts';
import type {
  Cual,
  Funcion,
  Situacion,
} from '#contenido/laminas/lam-donde-busca-el-compilador/situaciones.ts';

const { pasos } = z
  .object({ pasos: z.array(z.object({ id: z.string(), codigoDeSalida: z.number(), salida: z.string() })) })
  .parse(JSON.parse(readFileSync('ejemplos/nombres-dependientes/alarma/resultados.json', 'utf8')));

/** El paso del ejemplo en el que está compilada cada una. Con Clang se llama igual y acaba en `-clang`. */
const COMPILADA: readonly (readonly [Cual, string])[] = [
  ['la-de-siempre', 'alarma'],
  ['la-del-argumento', 'alarma'],
  ['un-metodo-en-medio', 'metodo'],
  ['declarada-en-el-bloque', 'bloque'],
  ['una-variable-igual', 'variable'],
  ['un-using-en-el-bloque', 'using'],
  ['nadie-alrededor', 'nadie'],
  ['nada-por-ningun-lado', 'nada'],
  ['escrita-mas-abajo', 'mas-abajo'],
  ['la-base-que-depende-de-t', 'plantilla'],
  ['con-un-siete', 'siete'],
  ['dos-en-el-mismo-sitio', 'dos-juntas'],
  ['entre-parentesis', 'parentesis'],
  ['la-de-su-base', 'base'],
  ['una-lista-de-puntos', 'lista'],
  ['con-el-apellido', 'apellido'],
  ['dos-iguales', 'dos-iguales'],
];

/** Lo que piden y cómo se llaman las que valen, tal como lo escribe el programa. */
function lasQueValen({ terrazas, cajones, junto, valen }: Situacion): readonly (string | undefined)[] {
  const primera = [terrazas.bloque, terrazas.clase, terrazas.espacio, terrazas.global].find(
    (una): una is Funcion => typeof una === 'object',
  );
  return valen.map((id) => {
    const una = id === 'primera' ? primera : id === 'junto' ? junto : cajones[id].halla;
    return typeof una === 'object' ? `${una.nombre}${una.pide}` : undefined;
  });
}

describe('la función que se queda en alto', () => {
  it('está compilada en todas las situaciones', () => {
    expect(COMPILADA.map(([cual]) => cual)).toEqual(Object.keys(SITUACIONES));
  });

  it.each(COMPILADA.flatMap(([cual, paso]) => [[cual, paso] as const, [cual, `${paso}-clang`] as const]))(
    'en «%s» es la que se llama en el paso %s',
    (cual, id) => {
      const { codigoDeSalida, salida } = pasos.find((paso) => paso.id === id) ?? {};
      const valen = lasQueValen(SITUACIONES[cual]);
      expect(codigoDeSalida).toBeDefined();
      expect(valen).not.toContain(undefined);
      // Si no vale ninguna, o valen dos por igual, el programa no compila.
      expect(codigoDeSalida === 0 ? [salida?.split('\n')[0]] : 'no compila').toEqual(
        valen.length === 1 ? valen : 'no compila',
      );
    },
  );
});
