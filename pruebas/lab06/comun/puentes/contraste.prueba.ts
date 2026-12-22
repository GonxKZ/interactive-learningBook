/** Las reglas de los genéricos frente a `javac`, con jerarquías al azar. Ver `medir.ts`. */
import { readFileSync } from 'node:fs';
import { expect, it } from 'vitest';
import { z } from 'zod';
import { CASOS, SEMILLA } from './casos.ts';
import { loQueDiceElModelo } from './modelo.ts';

const medidas = z
  .object({
    semilla: z.number(),
    herramienta: z.string(),
    programas: z.array(z.array(z.string()).nullable()),
  })
  .parse(JSON.parse(readFileSync(new URL('medidas.json', import.meta.url), 'utf8')));

it('escribe los mismos métodos, firmas y puentes que `javac` en los programas que compilan', () => {
  expect(medidas.semilla).toBe(SEMILLA);
  const compilan = medidas.programas.flatMap((programa, cual) =>
    programa === null ? [] : [{ programa, clases: CASOS[cual] ?? [] }],
  );
  expect(compilan.length).toBeGreaterThan(400);
  expect(compilan.map(({ clases }) => loQueDiceElModelo(clases))).toEqual(
    compilan.map(({ programa }) => programa),
  );
});
