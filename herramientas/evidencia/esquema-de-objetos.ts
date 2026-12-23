/** Lo que escriben los observadores de Python y de Java, comprobado antes de fiarse de ello. */
import { z } from 'zod';
import type { InstanteDeObjetos } from '#dominio/evidencia/objetos.ts';

const valor = z.strictObject({ tipo: z.string(), texto: z.string(), a: z.int().min(1).nullable() });
const campo = z.strictObject({ nombre: z.string(), valor });

const instante = z.strictObject({
  archivo: z.string(),
  linea: z.int().min(1).nullable(),
  pila: z.array(
    z.strictObject({
      numero: z.int().min(1),
      funcion: z.string(),
      archivo: z.string(),
      linea: z.int().min(1),
      datos: z.array(z.strictObject({ nombre: z.string(), linea: z.int().min(1), valor })),
    }),
  ),
  estaticas: z.array(
    z.strictObject({ de: z.enum(['clase', 'modulo']), nombre: z.string(), datos: z.array(campo) }),
  ),
  objetos: z.array(
    z.strictObject({
      numero: z.int().min(1),
      tipo: z.string(),
      texto: z.string(),
      campos: z.array(campo),
      vivo: z.boolean(),
    }),
  ),
  devuelto: z.strictObject({ marco: z.int().min(1), valor }).nullable(),
  salida: z.string(),
}) satisfies z.ZodType<InstanteDeObjetos>;

const grabacion = z.strictObject({
  instantes: z.array(instante),
  /** Por qué acabó: el programa terminó, o se llegó al máximo de instantes o de tiempo. */
  fin: z.enum(['termina', 'instantes', 'tiempo']),
  codigo: z.int().nullable(),
  senal: z.string().nullable(),
  /** Todo lo que escribió, también después del último instante. */
  salida: z.string(),
  /** Por qué no se ha podido seguir, dicho para el autor. */
  problema: z.string().nullable(),
});

export type GrabacionDeObjetos = z.infer<typeof grabacion>;

export const leerObjetos = (datos: unknown): GrabacionDeObjetos => grabacion.parse(datos);
