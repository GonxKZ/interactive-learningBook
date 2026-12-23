/** Lo que guarda `generar.ts` y vuelve a leer la prueba: una tanda por semilla. */
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { z } from 'zod';

export const RESULTADOS = join(import.meta.dirname, 'resultados.json');

const tandas = z.array(
  z.object({
    semilla: z.int(),
    fecha: z.string(),
    linux: z.string(),
    compilador: z.string(),
    resumen: z.object({
      secuencias: z.int(),
      operaciones: z.int(),
      menores: z.int(),
      mayores: z.int(),
      copias: z.int(),
      senales: z.int(),
      cortadas: z.int(),
    }),
    /** Las secuencias que no coincidieron la primera vez, con la operación en la que se separaron. */
    dudosas: z.array(
      z.object({
        secuencia: z.int(),
        operacion: z.int(),
        orden: z.string(),
        linux: z.string(),
        mesa: z.string(),
        /** En cuántas de las tres repeticiones volvió a haber alguna diferencia. */
        otraVez: z.int(),
      }),
    ),
    muestra: z.array(z.string()),
  }),
);
export type Tanda = z.infer<typeof tandas>[number];

export const leerTandas = (): readonly Tanda[] =>
  existsSync(RESULTADOS) ? tandas.parse(JSON.parse(readFileSync(RESULTADOS, 'utf8'))) : [];
