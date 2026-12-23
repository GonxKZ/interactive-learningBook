/** Lo que hicieron los algoritmos de la mesa, compilados y ejecutados (`ejecutar.ts`), contra lo que promete. */
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { z } from 'zod';
import { CATALOGO, promesaDe } from '#dominio/laboratorios/lab09/cerrojos/algoritmos.ts';

const { algoritmos, vueltasPorHilo } = z
  .object({
    compilador: z.string().startsWith('g++'),
    vueltasPorHilo: z.number(),
    algoritmos: z.array(
      z.object({
        nombre: z.string(),
        promete: z.object({ exclusion: z.boolean(), avance: z.boolean() }),
        vueltas: z.number(),
        choques: z.number(),
        atascos: z.number(),
        perdidas: z.number(),
        avisaThreadSanitizer: z.boolean().nullable(),
      }),
    ),
  })
  .parse(JSON.parse(readFileSync(new URL('resultados/ejecuciones.json', import.meta.url), 'utf8')));

describe('compilados con GCC y ejecutados', () => {
  it('están todos los de la mesa, con la promesa que tienen hoy', () => {
    for (const algoritmo of CATALOGO) {
      const suyo = algoritmos.find(({ nombre }) => nombre === algoritmo.nombre);
      expect(suyo?.promete, algoritmo.nombre).toEqual(promesaDe(algoritmo, 'x86'));
    }
  });

  it.each(algoritmos)('$nombre hace lo que la mesa dice', (uno) => {
    const { promete, choques, perdidas, atascos, vueltas } = uno;
    // Una suma se pierde solo si dos hilos han estado dentro a la vez.
    expect(choques + perdidas > 0).toBe(!promete.exclusion);
    expect(atascos > 0).toBe(!promete.avance);
    if (promete.exclusion && promete.avance) expect(vueltas).toBe(vueltasPorHilo);
  });

  it('ThreadSanitizer no avisa de los que son correctos en C++', () => {
    const correctos = algoritmos.filter(({ promete }) => promete.exclusion && promete.avance);
    expect(correctos.map(({ avisaThreadSanitizer }) => avisaThreadSanitizer)).toEqual(
      correctos.map(() => false),
    );
  });
});
