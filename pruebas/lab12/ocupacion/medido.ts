/** Lo que guarda `contrastar.ts` de la GPU. */
import { z } from 'zod';

const cifras = z.array(z.number());

export const medido = z.object({
  huellas: z.object({ almacen: z.string(), turnos: z.string(), tiempos: z.string() }),
  entorno: z.record(z.string(), z.union([z.string(), z.number()])),
  /** Bytes de memoria compartida que CUDA se queda en cada bloque. */
  reservada: z.number(),
  /** Los registros de cada kernel que se ha preguntado. */
  registros: cifras,
  /** Para cada bloque, desde qué registros caben cuántos: `[registros, bloques]`. */
  caben: z.array(
    z.object({
      hilos: z.number(),
      compartida: z.number(),
      tramos: z.array(z.tuple([z.number(), z.number()])),
    }),
  ),
  /** Los bloques que ha habido juntos en un SM, vistos en marcha. */
  juntos: z.array(
    z.object({ registros: z.number(), hilos: z.number(), previstos: z.number(), vistos: z.number() }),
  ),
  /** Lo que tarda cada cosa por separado. `traer` y `guardar`, primero con un SM trabajando y después con todos. */
  tiempos: z.object({ cuenta: cifras, lectura: cifras, leer: cifras, traer: cifras, guardar: cifras }),
  /** En qué ciclo acaba cada warp de una parte del SM, con los bloques en el orden en que acaban. */
  acaban: z.array(z.object({ bloques: z.number(), warps: z.number(), fines: cifras })),
  /** De cada lanzamiento, en qué ciclo acaba cada bloque de un SM. */
  lanzados: z.array(
    z.object({
      clave: z.string(),
      registros: z.number(),
      pedidos: z.number(),
      caben: z.number(),
      cuentas: z.number(),
      fines: cifras,
    }),
  ),
});

export type Medido = z.infer<typeof medido>;
export type Caben = Medido['caben'][number];
export type Lanzado = Medido['lanzados'][number];
