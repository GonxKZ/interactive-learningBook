/** Lo que escriben los observadores, comprobado antes de fiarse de ello. */
import { z } from 'zod';
import type { DatoObservado, Observacion } from '#dominio/evidencia/observacion.ts';

const direccion = z.int().min(0);
const forma = {
  nombre: z.string(),
  tipo: z.string(),
  direccion: direccion.nullable(),
  bytes: z.int().min(0),
  valor: z.string(),
  contenido: z.string().nullable(),
  puntero: z
    .strictObject({
      a: direccion,
      bytes: z.int().min(0),
      funcion: z.string().nullable(),
      dentro: z.boolean(),
    })
    .nullable(),
  texto: z.boolean(),
  estado: z.enum(['sin-inicializar', 'vivo', 'movido', 'terminado']),
};
const dato: z.ZodType<DatoObservado, DatoObservado> = z.strictObject({
  ...forma,
  get partes() {
    return z.array(dato);
  },
});
const variable = z.strictObject({ ...forma, partes: z.array(dato), linea: z.int(), nacida: z.boolean() });
const global_ = z.strictObject({
  ...forma,
  partes: z.array(dato),
  funcion: z.string().nullable(),
  constante: z.boolean(),
});

const hilo = z.strictObject({
  numero: z.int(),
  nombre: z.string(),
  archivo: z.string(),
  linea: z.int().nullable(),
  pila: z.array(
    z.strictObject({
      numero: z.int(),
      funcion: z.string(),
      archivo: z.string(),
      linea: z.int(),
      inicio: direccion,
      fin: direccion,
      guardados: z.array(z.strictObject({ registro: z.string(), direccion })),
      datos: z.array(variable),
    }),
  ),
});

const tramo = z.tuple([direccion, direccion]);

const observacion = z.strictObject({
  instantes: z.array(
    z.strictObject({
      hilos: z.tuple([hilo], hilo),
      regiones: z.array(
        z.strictObject({
          seccion: z.enum(['.data', '.bss', '.rodata', '.data.rel.ro', '.tdata']),
          hilo: z.int().nullable(),
          inicio: direccion,
          datos: z.array(global_),
        }),
      ),
      bloques: z.array(
        z.strictObject({
          numero: z.int(),
          direccion,
          bytes: z.int().min(0),
          estado: z.enum(['reservado', 'liberado']),
          contenido: dato.nullable(),
        }),
      ),
      devuelto: z.strictObject({ marco: z.int(), dato }).nullable(),
      salida: z.string(),
    }),
  ),
  zonas: z.array(tramo),
  monton: tramo.nullable(),
  /** Por qué acabó: el programa terminó, se llegó al máximo de instantes o de tiempo, o no puede seguir ningún hilo. */
  fin: z.enum(['termina', 'instantes', 'tiempo', 'bloqueo']),
  /** El resto de dividir por 128 la dirección en la que empezó la pila. */
  alineacion: z.int().min(0),
  codigo: z.int().nullable(),
  senal: z.string().nullable(),
  /** Todo lo que escribió, también después del último instante. */
  salida: z.string(),
});

export type Grabada = Observacion & Omit<z.infer<typeof observacion>, keyof Observacion>;

export const leerObservacion = (datos: unknown): Grabada => observacion.parse(datos);
