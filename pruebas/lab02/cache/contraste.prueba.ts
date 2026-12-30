/**
 * Lo que dice la mesa `lab02/cache`, contra lo que se ha visto ejecutar.
 *
 * `accesos/resultados.json` lo escribe `accesos/generar.ts`. Aquí no se ejecuta nada: se comprueba que el
 * modelo sigue siendo el de entonces.
 */
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { z } from 'zod';
import { accesosDelModelo, programasDeLaMesa } from './accesos/generar.ts';

const CARPETA = dirname(fileURLToPath(import.meta.url));
const leer = (ruta: string): unknown => JSON.parse(readFileSync(join(CARPETA, ruta), 'utf8'));

const { herramienta, contrastados } = z
  .object({
    herramienta: z.string(),
    compilador: z.string(),
    contrastados: z
      .array(z.object({ programa: z.looseObject({ tipo: z.string() }), accesos: z.string() }))
      .min(1),
  })
  .parse(leer('accesos/resultados.json'));

describe(`los accesos de cada programa son los que ha visto ${herramienta}`, () => {
  const grabados = new Map(contrastados.map(({ programa, accesos }) => [JSON.stringify(programa), accesos]));

  it('hay una grabación de cada programa de la mesa, y de ninguno más', () => {
    expect([...grabados.keys()]).toEqual(programasDeLaMesa().map((programa) => JSON.stringify(programa)));
  });

  it.each(programasDeLaMesa())('$tipo toca los mismos datos en el mismo orden', (programa) => {
    expect(accesosDelModelo(programa).join('|')).toBe(grabados.get(JSON.stringify(programa)));
  });
});
