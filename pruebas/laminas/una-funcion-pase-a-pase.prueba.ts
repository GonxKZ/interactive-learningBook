/** Las líneas de `lam-una-funcion-pase-a-pase` son las que da el ejemplo del capítulo. */
import { readFileSync } from 'node:fs';
import { expect, it } from 'vitest';
import { z } from 'zod';
import {
  BLOQUES,
  cuantas,
  EJECUTADAS,
  lasQueQuita,
  loQuePone,
  MOMENTOS,
} from '#contenido/laminas/lam-una-funcion-pase-a-pase/lineas.ts';

const { pasos } = z
  .object({ pasos: z.array(z.object({ id: z.string(), salida: z.string() })) })
  .parse(JSON.parse(readFileSync('ejemplos/optimizacion/pases/resultados.json', 'utf8')));
const salidaDe = (id: string): readonly string[] =>
  pasos
    .find((paso) => paso.id === id)
    ?.salida.trimEnd()
    .split('\n') ?? [];

it.each([
  ['golpes', 0],
  ['constantes', 1],
  ['valores', 2],
  ['acabada', 5],
])('después de «%s» tiene las líneas de la salida, en su orden', (id, momento) => {
  // Las de las instrucciones van sangradas. Las otras son el nombre de la función y los de sus bloques.
  const suyas = salidaDe(id).flatMap((linea) => (linea.startsWith('  ') ? [linea.trim()] : []));
  expect(suyas.length).toBeGreaterThan(0);
  expect(BLOQUES.flat().flatMap((fila) => loQuePone(fila, momento) ?? [])).toEqual(suyas);
});

it('en cada momento hay tantas líneas y se ejecutan tantas instrucciones como dice la tabla', () => {
  const [, ...filas] = salidaDe('cuenta').map((linea) => linea.split(/ {2,}/u));
  expect(filas.map(([, lineas, ejecutadas]) => [Number(lineas), Number(ejecutadas)])).toEqual(
    MOMENTOS.map((momento, i) => [cuantas(i), EJECUTADAS[momento]]),
  );
});

it('el pase de los bucles no quita ninguna, la cambia de sitio', () => {
  expect(lasQueQuita(3).map(({ id }) => id)).toEqual(['mitad']);
  expect(cuantas(3)).toBe(cuantas(2));
});
