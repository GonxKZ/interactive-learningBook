/**
 * Lo que cuenta la mesa de cada expresión del catálogo, con su porqué y su párrafo. Que cada una compile o no,
 * y con qué tipo, lo ha comprobado antes `contrastar-clases.ts` con GCC y Clang.
 */
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { z } from 'zod';
import { decltypeDe } from '#dominio/laboratorios/lab05/comun/categorias.ts';
import { escribirTipo } from '#dominio/laboratorios/lab05/comun/tipos.ts';
import { CATALOGO } from './catalogo-de-clases.ts';
import { tasarFamilia } from './clases-al-azar.ts';
import type { Tasada } from './generador.ts';

function contar({ texto, juicio, fallo }: Tasada): string {
  if (juicio === null)
    return `${fallo?.clase === 'limite' ? '?' : '✗'} ${texto}\n    ${fallo?.mensaje ?? ''}${fallo?.regla === null ? '' : ` ${fallo?.regla ?? ''}`}`;
  const { conParentesis, sinParentesis } = decltypeDe(juicio);
  const tipos = [...new Set([conParentesis, sinParentesis].map((tipo) => escribirTipo(tipo)))];
  return `✓ ${texto} · ${juicio.categoria} · ${tipos.join(' o ')}\n    ${juicio.porque} ${juicio.regla}`;
}

const { muestra, ...cifras } = z
  .object({
    familias: z.number(),
    expresiones: z.number(),
    aceptadas: z.number(),
    rechazadas: z.number(),
    diferencias: z.literal(0),
    muestra: z.array(
      z.object({ clases: z.array(z.string()), expresiones: z.record(z.string(), z.string().nullable()) }),
    ),
  })
  .parse(JSON.parse(readFileSync(new URL('./contraste-clases.json', import.meta.url), 'utf8')));

describe('lo que una clase deja hacer', () => {
  it('cada expresión del catálogo cuenta por qué se puede o por qué no', async () => {
    const textos = CATALOGO.flatMap((familia) => [
      ...familia.clases.map((clase) => `# ${clase}`),
      ...tasarFamilia(familia).map(contar),
    ]);
    await expect(`${textos.join('\n')}\n`).toMatchFileSnapshot('./juicios.txt');
  });

  it('las clases al azar dan lo mismo que dieron GCC y Clang', { timeout: 60_000 }, () => {
    for (const { clases, expresiones } of muestra) {
      const ahora = tasarFamilia({ clases, expresiones: Object.keys(expresiones) }).map(
        ({ texto, juicio, fallo }) => [
          texto,
          juicio === null ? (fallo?.mensaje ?? null) : escribirTipo(decltypeDe(juicio).conParentesis),
        ],
      );
      expect(Object.fromEntries(ahora)).toEqual(expresiones);
    }
    expect(muestra).toHaveLength(40);
    expect(cifras.familias).toBeGreaterThan(400);
    expect(Math.min(cifras.aceptadas, cifras.rechazadas)).toBeGreaterThan(cifras.expresiones / 4);
  });
});
