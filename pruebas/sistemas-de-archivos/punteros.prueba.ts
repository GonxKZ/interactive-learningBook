/**
 * Los bloques que calcula el dominio son los que gasta un ext2 de verdad: el ejemplo «cuantos-bloques»
 * guarda un archivo de cada tamaño en un disco recién hecho y pregunta a debugfs cuántos ha ocupado.
 */
import { existsSync, readFileSync } from 'node:fs';
import { describe, expect, test } from 'vitest';
import { z } from 'zod';
import { bloquesQueGasta } from '#dominio/instrumentos/ins-inodo-y-sus-punteros/geometria.ts';

const RUTA = 'ejemplos/sistemas-de-archivos/cuantos-bloques/resultados.json';
const RESULTADOS = z.object({ pasos: z.array(z.object({ id: z.string(), salida: z.string() })) });

describe.skipIf(!existsSync(RUTA))('los bloques que gasta un archivo en un ext2 de verdad', () => {
  test.each([1024, 4096])('con bloques de %i bytes', (bytesPorBloque) => {
    const { pasos } = RESULTADOS.parse(JSON.parse(readFileSync(RUTA, 'utf8')));
    const salida = pasos.find(({ id }) => id === `de-${bytesPorBloque}`)?.salida ?? '';
    const medidos = [...salida.matchAll(/^(\d+) bytes: (\d+) bloques$/gmu)].map(([, bytes, bloques]) => [
      Number(bytes),
      Number(bloques),
    ]);
    expect(medidos.length).toBeGreaterThan(10);
    const calculados = medidos.map(([bytes = 0]) => {
      const { datos, punteros } = bloquesQueGasta(bytes, bytesPorBloque);
      return [bytes, datos + punteros];
    });
    expect(calculados).toEqual(medidos);
  });
});
