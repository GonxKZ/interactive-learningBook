/** Lo que guarda `medir.ts` de cada programa. */
import { z } from 'zod';

const medida = z.object({
  /** Cuándo se ha quejado; nulo si ha llegado al final. */
  momento: z.enum(['compilar', 'usar', 'ejecutar']).nullable(),
  /** El texto de las líneas que señala, en el orden del archivo. */
  senala: z.array(z.string()),
  /** El primer error, sin el archivo ni la línea. Si se salta un trozo, lleva unos puntos suspensivos. */
  mensaje: z.string(),
  /** Cuántas líneas ha escrito en total. */
  largo: z.number(),
  /** Qué mensaje es, entre los que se guardan enteros. */
  entero: z.number().nullable(),
  salida: z.string(),
});
export const medidas = z.object({
  herramientas: z.array(z.string()),
  mensajes: z.array(z.string()),
  casos: z.array(medida),
});

export type Medida = z.infer<typeof medida>;
export type Medidas = z.infer<typeof medidas>;
