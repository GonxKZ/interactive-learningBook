/**
 * Lo que tocan los seis programas de C y C++, grabado con lackey, contra lo que dice el motor.
 *
 * `generar.ts` compila, graba y escribe en `resultados.json`, por cada caso, la huella de las partículas
 * al acabar, cuántos accesos hay, la secuencia entera de accesos sin optimizar y los bytes de cada línea
 * que se tocan con -O2. Aquí se vuelven a sortear los mismos casos y el motor tiene que decir lo mismo.
 */
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { z } from 'zod';
import { escribirResultado, simular, sortearCasos, VARIANTES } from './casos.ts';

const esquema = z.object({
  herramienta: z.string().startsWith('valgrind'),
  compilador: z.string(),
  biblioteca: z.string(),
  accesos: z.number().int().positive(),
  variantes: z
    .array(
      z.object({
        conBrasa: z.boolean(),
        bytesFrios: z.number().int().nonnegative(),
        casos: z.array(z.string()).min(100),
      }),
    )
    .length(VARIANTES.length),
});

const CARPETA = dirname(fileURLToPath(import.meta.url));
const grabado = esquema.parse(JSON.parse(readFileSync(join(CARPETA, 'resultados.json'), 'utf8')));
const PLAZO = 120_000;

describe(`los programas compilados con ${grabado.compilador}`, () => {
  it.each(grabado.variantes.map((variante, indice) => ({ indice, ...variante })))(
    'tocan lo mismo que el motor (brasa: $conBrasa, bytes de más: $bytesFrios)',
    ({ indice, conBrasa, bytesFrios, casos }) => {
      const variante = { conBrasa, bytesFrios };
      expect(variante).toEqual(VARIANTES[indice]);
      const nuestros = sortearCasos(indice, casos.length).map((caso) =>
        escribirResultado(simular(variante, caso)),
      );
      expect(nuestros).toEqual(casos);
    },
    PLAZO,
  );

  it('entre todos los casos están los seis programas, los punteros barajados y la caja de chispas', () => {
    const casos = grabado.variantes.flatMap(({ casos: suyos }, indice) => sortearCasos(indice, suyos.length));
    expect(new Set(casos.map(({ programa }) => programa)).size).toBe(6);
    expect(casos.some(({ barajados }) => barajados)).toBe(true);
    expect(casos.some(({ soloChispas }) => soloChispas)).toBe(true);
  });
});
