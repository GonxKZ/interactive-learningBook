/**
 * Contraste de la mesa de fallos con Linux.
 *
 * `resultados.json` lo escribe `generar.ts`. Aquí se vuelve a pasar por el motor una muestra de lo que
 * contestó Linux, y se comprueba que el contraste entero acabó sin diferencias.
 */
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { z } from 'zod';
import { comparar } from './comparar.ts';

const { resumen, muestra } = z
  .object({
    linux: z.string(),
    resumen: z.object({
      secuencias: z.int(),
      operaciones: z.int(),
      menores: z.int(),
      mayores: z.int(),
      copias: z.int(),
      senales: z.int(),
      cortadas: z.int(),
      diferencias: z.int(),
    }),
    muestra: z.array(z.string()),
  })
  .parse(JSON.parse(readFileSync(join(import.meta.dirname, 'resultados.json'), 'utf8')));
const secuencias = muestra.map((una) => una.split('|'));

describe('Linux', () => {
  it('no se separó del motor en ninguna operación del contraste entero', () => {
    expect(resumen.diferencias).toBe(0);
    expect(resumen.operaciones).toBeGreaterThan(500_000);
  });
  it('hubo de todo: fallos menores, mayores, copias y señales, y pocas secuencias se cortaron', () => {
    const { operaciones, menores, mayores, copias, senales, cortadas } = resumen;
    for (const cuantos of [menores, mayores, copias, senales]) expect(cuantos / operaciones).toBeGreaterThan(0.02);
    expect(cortadas / resumen.secuencias).toBeLessThan(0.1);
  });
  it('contestó lo mismo que el motor en la muestra', () => {
    const comparadas = secuencias.map(comparar);
    expect(comparadas.flatMap(({ diferencias }) => diferencias)).toEqual([]);
    expect(comparadas.reduce((suma, { operaciones }) => suma + operaciones, 0)).toBeGreaterThan(1500);
  });
});

describe('la comparación', () => {
  it('se entera si Linux hubiera contestado otra cosa en cualquiera de los campos', () => {
    const [secuencia = []] = secuencias;
    const ultima = secuencia.at(-1)?.split(' ') ?? [];
    for (let campo = 1; campo < ultima.length; campo += 1) {
      const otra = ultima.map((valor, indice) => (indice === campo ? `${valor}1` : valor)).join(' ');
      expect(comparar([...secuencia.slice(0, -1), otra]).diferencias).toHaveLength(1);
    }
  });
});
