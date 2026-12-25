/** El árbol que se dibuja y el orden en que salen las paredes son los que imprime el ejemplo del capítulo. */
import { readFileSync } from 'node:fs';
import { expect, it } from 'vitest';
import { z } from 'zod';
import { letraDe, ORDEN, TROZOS } from '#contenido/laminas/lam-arbol-bsp-de-un-mapa/montaje.ts';

const guardado = z.object({ pasos: z.array(z.object({ id: z.string(), salida: z.string() })) });
const { pasos } = guardado.parse(
  JSON.parse(readFileSync('ejemplos/tres-dimensiones-sin-gpu/paredes/resultados.json', 'utf8')),
);
const salida = pasos.find(({ id }) => id === 'orden')?.salida ?? '';

/** Los nodos de debajo de uno, con la misma sangría con la que los escribe el programa. */
const escribir = (padre: string | null, sangria: string): readonly string[] =>
  ['delante', 'detrás', null].flatMap((lado) =>
    TROZOS.filter((uno) => uno.padre === padre && uno.lado === lado).flatMap(({ id }) => [
      `${sangria}${lado === null ? '' : `${lado} `}${letraDe(id)}`,
      ...escribir(id, `${sangria}  `),
    ]),
  );

it('el árbol tiene los mismos nodos, y cada uno cuelga del mismo lado', () => {
  expect(salida.startsWith(`${escribir(null, '').join('\n')}\n`)).toBe(true);
});

it('desde la esquina salen en el mismo orden', () => {
  const [, orden = ''] = /^desde \(0, 0\): (.*)$/mu.exec(salida) ?? [];
  expect(orden.replace(/[()]/gu, '')).toBe(ORDEN.map(letraDe).join(' '));
});

/** Dónde está un punto respecto a la recta de B, que es y = 6. */
const lados = TROZOS.map(({ id, de, a }) => ({ id, encima: [de, a].map(([, y]) => y - 6) }));

it('la recta de B deja a cada lado lo que cuelga de ese lado', () => {
  for (const { id, encima } of lados.filter(({ id }) => id !== 'A' && id !== 'B'))
    expect([id, encima.every((uno) => (id.endsWith('2') ? uno >= 0 : uno <= 0))]).toEqual([id, true]);
});
