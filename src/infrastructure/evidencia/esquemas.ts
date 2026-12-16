/**
 * Esquemas de los archivos de la evidencia. Un archivo que no encaja no se usa: se dice qué campo falla.
 *
 * Los objetos son estrictos: una clave mal escrita, como «determinsta», es un error y no un dato que
 * se ignora en silencio.
 */
import { z } from 'zod';
import type { IdEjemplo } from '#dominio/compartido/identificadores.ts';
import { LENGUAJES_OBSERVABLES } from '#dominio/evidencia/evidencia.ts';
import type { ManifiestoDeEjemplo, ResultadoDeEjemplo } from '#dominio/evidencia/evidencia.ts';

const algo = z.string().min(1, 'no puede estar vacío');
/** Una lista de textos con al menos uno. */
const textos = (mensaje: string) =>
  z
    .array(algo)
    .min(1, mensaje)
    .pipe(z.tuple([algo], algo));

const idEjemplo = z.custom<IdEjemplo>(
  (valor) => typeof valor === 'string' && /^[^/\s]+\/[^/\s]+$/u.test(valor),
  'un ejemplo se nombra «capítulo/nombre»',
);

function esExpresionRegular(patron: string): boolean {
  try {
    new RegExp(patron, 'mu');
    return true;
  } catch {
    return false;
  }
}

const salidaEsperada = z.union([
  z.strictObject({ contiene: algo }),
  z.strictObject({ patron: algo.refine(esExpresionRegular, 'no es una expresión regular válida') }),
]);

const expectativa = z.discriminatedUnion('clase', [
  z.strictObject({ clase: z.literal('exito'), salida: z.exactOptional(salidaEsperada) }),
  z.strictObject({ clase: z.literal('avisa'), diagnostico: algo }),
  z.strictObject({ clase: z.literal('no-compila'), diagnostico: algo }),
  z.strictObject({ clase: z.literal('no-enlaza'), diagnostico: algo }),
  z.strictObject({
    clase: z.literal('termina-con'),
    codigo: z.int().min(0).max(255),
    salida: z.exactOptional(salidaEsperada),
  }),
  z.strictObject({
    clase: z.literal('muere-por'),
    senal: z.enum(['SIGSEGV', 'SIGABRT', 'SIGBUS', 'SIGILL', 'SIGFPE', 'SIGTRAP']),
  }),
  z.strictObject({
    clase: z.literal('detectado-por'),
    herramienta: z.enum(['address', 'undefined', 'thread', 'memory', 'leak', 'valgrind', 'miri']),
    aviso: algo,
  }),
]);

const paso = z.strictObject({
  id: algo,
  titulo: algo,
  orden: algo,
  espera: expectativa,
  limites: z.exactOptional(
    z.strictObject({ segundos: z.exactOptional(z.number()), memoriaMiB: z.exactOptional(z.int()) }),
  ),
});

const ejecucion = z.strictObject({
  lenguaje: z.enum(LENGUAJES_OBSERVABLES),
  preparar: z.exactOptional(algo),
  programa: algo,
  funciones: z.exactOptional(z.array(algo)),
  region: z.exactOptional(algo),
  instantes: z.exactOptional(z.int().min(1).max(5000)),
  comentarios: z.exactOptional(
    z.array(z.strictObject({ en: algo, archivo: z.exactOptional(algo), texto: algo })),
  ),
});

const medicion = z.strictObject({
  paso: algo,
  pregunta: algo,
  magnitud: algo,
  unidad: algo,
  variable: algo,
  amenazas: textos('di al menos una amenaza'),
});

export const esquemaDeManifiesto = z.strictObject({
  id: idEjemplo,
  titulo: algo,
  archivos: textos('un ejemplo tiene al menos un archivo'),
  pasos: z
    .array(paso)
    .min(1, 'un ejemplo tiene al menos un paso')
    .pipe(z.tuple([paso], paso)),
  determinista: z.boolean(),
  ejecucion: z.exactOptional(ejecucion),
  medicion: z.exactOptional(medicion),
});

const huellas = z.strictObject({
  manifiesto: algo,
  archivos: z.array(z.strictObject({ nombre: algo, huella: algo })),
});

export const esquemaDeResultado = z.strictObject({
  id: idEjemplo,
  huella: algo,
  huellas: z.exactOptional(huellas),
  ejecutado: z.iso.datetime(),
  herramientas: z.record(z.string(), z.string()),
  pasos: z.array(
    z.strictObject({
      id: algo,
      orden: algo,
      codigoDeSalida: z.int().nullable(),
      senal: z.string().nullable(),
      salida: z.string(),
      errores: z.string(),
    }),
  ),
});

/** Resumen corto de por qué un dato no encaja: «pasos.0.espera.clase: …». */
export function explicarFallo(error: z.ZodError): string {
  return error.issues
    .slice(0, 3)
    .map(({ path, message }) => (path.length === 0 ? message : `${path.join('.')}: ${message}`))
    .join('; ');
}

type Lectura<T> =
  { readonly bien: true; readonly valor: T } | { readonly bien: false; readonly motivo: string };

const enCastellano = { error: z.locales.es().localeError };

export function leerManifiesto(datos: unknown): Lectura<ManifiestoDeEjemplo> {
  const leido = esquemaDeManifiesto.safeParse(datos, enCastellano);
  return leido.success
    ? { bien: true, valor: leido.data }
    : { bien: false, motivo: explicarFallo(leido.error) };
}

export function leerResultado(datos: unknown): Lectura<ResultadoDeEjemplo> {
  const leido = esquemaDeResultado.safeParse(datos, enCastellano);
  return leido.success
    ? { bien: true, valor: leido.data }
    : { bien: false, motivo: explicarFallo(leido.error) };
}
