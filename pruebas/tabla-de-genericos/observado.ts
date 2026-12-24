/** Lo que hacen de verdad los compiladores con la pila, y cómo se guarda. */
import { z } from 'zod';
import type { Lenguaje } from '#dominio/instrumentos/ins-tabla-de-genericos/lenguajes.ts';

/** C# falta: no se ha podido ejecutar en este equipo. */
export const EJECUTADOS = [
  'c',
  'cpp',
  'rust',
  'java',
  'typescript',
  'python',
] as const satisfies readonly Lenguaje[];

const esquemaDeLoVisto = z.strictObject({
  version: z.string(),
  /** Si se traduce una función que le pide al tipo algo que nadie ha dicho que tenga. */
  aceptaLoQueDepende: z.boolean(),
  /** Y si usa un nombre que no existe para ningún tipo. */
  aceptaLoQueNoExiste: z.boolean(),
  /** «0 2 otro otra»: la función y la clase de la pila de enteros y de la de textos. */
  parejas: z.array(z.string()).length(6),
  /** Lo que dice de sí misma la pila, si se le puede preguntar. */
  dice: z.array(z.string()),
  /** Al meter un texto en una pila de enteros y en otra de decimales, y sumarle 1. */
  colar: z.array(
    z.strictObject({ seQueja: z.boolean(), escribe: z.string().nullable(), acabaCon: z.string() }),
  ),
});
export type LoVisto = z.infer<typeof esquemaDeLoVisto>;

export const esquemaDeGrabacion = z.strictObject({
  fecha: z.iso.date(),
  lenguajes: z.record(z.enum(EJECUTADOS), esquemaDeLoVisto),
});
