/**
 * Los relatos de las láminas se leen seguidos, como un capítulo, y pasan la misma revisión de estilo. Aquí se
 * exigen los errores y los dos avisos que se oyen al leer una lámina entera: todas las frases cortas y todos
 * los títulos con el mismo comienzo. Los demás avisos los mira quien la lee.
 */
import { existsSync, readdirSync } from 'node:fs';
import { resolve } from 'node:path';
import { ejecutar } from '#herramientas/prosa/orden.ts';
import { describe, expect, it } from 'vitest';

const RAIZ = resolve(import.meta.dirname, '../..');
const LAMINAS = 'contenido/laminas';
const EXIGIDOS: ReadonlySet<string> = new Set(['faltan-frases-largas', 'titulos-con-la-misma-hechura']);

/** Las que se escribieron antes de que la revisión leyera los relatos. La lista solo puede menguar. */
const POR_REESCRIBIR: ReadonlySet<string> = new Set(['lam-organizacion-de-la-dram']);

const conRelatos = readdirSync(resolve(RAIZ, LAMINAS)).filter((lamina) =>
  existsSync(resolve(RAIZ, LAMINAS, lamina, 'relatos.ts')),
);

const { salida } = ejecutar(
  conRelatos.map((lamina) => `${LAMINAS}/${lamina}/relatos.ts`),
  RAIZ,
);
const hallazgos = [...salida.matchAll(/^(\S+):(\d+):\d+ {2}(error|aviso) {2}([a-z-]+)$/gmu)];

/** Lo que hay que arreglar en una lámina, con su línea y la regla que lo dice. */
const porArreglar = (lamina: string): string[] =>
  hallazgos
    .filter(([, ruta]) => ruta === `${LAMINAS}/${lamina}/relatos.ts`)
    .filter(([, , , gravedad, regla]) => gravedad === 'error' || EXIGIDOS.has(regla ?? ''))
    .map(([, , linea, , regla]) => `línea ${String(linea)}: ${String(regla)}`);

describe('cómo están escritos los relatos', () => {
  it.each(conRelatos.filter((lamina) => !POR_REESCRIBIR.has(lamina)))('%s', (lamina) => {
    expect(porArreglar(lamina)).toEqual([]);
  });

  it.each([...POR_REESCRIBIR])('%s sigue por reescribir: si ya no, se quita de la lista', (lamina) => {
    expect(conRelatos).toContain(lamina);
    expect(porArreglar(lamina)).not.toEqual([]);
  });
});
