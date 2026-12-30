/** Lo que guarda `medir.ts` de cada programa, en un archivo por lenguaje. */
import { readFileSync } from 'node:fs';
import { z } from 'zod';
import type { Lenguaje } from '#dominio/laboratorios/lab06/cuando-se-queja/tipos.ts';

const queja = z.object({
  momento: z.enum(['compilar', 'usar', 'ejecutar']),
  /** El texto de las líneas que señala, en el orden del archivo. */
  senala: z.array(z.string()),
  /** El primer error, sin el archivo ni la línea. Si se salta un trozo, lleva unos puntos suspensivos. */
  mensaje: z.string(),
  /** Cuántas líneas ha escrito en total. */
  largo: z.number(),
  /** Qué mensaje es, entre los que se guardan enteros. */
  entero: z.number(),
});
const medida = z.object({
  /** En orden. Solo hay más de una si el programa se puede ejecutar a pesar de la primera. */
  quejas: z.array(queja),
  /** Lo que ha escrito el programa, si se ha podido ejecutar. */
  salida: z.string(),
});
const medidas = z.object({
  herramientas: z.array(z.string()),
  mensajes: z.array(z.string()),
  casos: z.array(medida),
});

export type QuejaMedida = z.infer<typeof queja>;
export type Medida = z.infer<typeof medida>;
export type Medidas = z.infer<typeof medidas>;

export const leerMedidas = (lenguaje: Lenguaje): Medidas =>
  medidas.parse(JSON.parse(readFileSync(new URL(`medidas/${lenguaje}.json`, import.meta.url), 'utf8')));
