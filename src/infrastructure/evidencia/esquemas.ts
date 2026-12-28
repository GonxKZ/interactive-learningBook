/**
 * Esquemas de los archivos de la evidencia. Un archivo que no encaja no se usa: se dice qué campo falla.
 *
 * Los objetos son estrictos: una clave mal escrita, como «determinsta», es un error y no un dato que
 * se ignora en silencio.
 */
import { z } from 'zod';
import type { IdEjemplo, IdRayosX } from '#dominio/compartido/identificadores.ts';
import { CLASES_DE_ELEMENTO } from '#dominio/conexiones/conexiones.ts';
import type { Elemento } from '#dominio/conexiones/conexiones.ts';
import { CATEGORIAS_EPISTEMICAS } from '#dominio/epistemologia/categoria.ts';
import {
  ARQUITECTURAS,
  CAPAS_GENERABLES,
  DETECTORES,
  LENGUAJES_OBSERVABLES,
  PROFUNDIDADES,
  PROFUNDIDADES_EXPLICADAS,
} from '#dominio/evidencia/evidencia.ts';
import type {
  ArquitecturaDeGpu,
  DatoEnMemoria,
  Ejecucion,
  ManifiestoDeEjemplo,
  ManifiestoDeRayosX,
  Medicion,
  RayosX,
  ResultadoDeEjemplo,
} from '#dominio/evidencia/evidencia.ts';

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

const opcionesDeLaEspera = [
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
    herramienta: z.enum(DETECTORES),
    aviso: algo,
  }),
] as const;

/**
 * Sin esto, un paso sin «espera» o con una clase mal escrita solo diría «Entrada inválida», y quien
 * escribe el manifiesto no sabría qué poner.
 */
function explicarLaEspera(problema: {
  readonly code?: string;
  readonly input?: unknown;
}): string | undefined {
  if (problema.input === undefined) {
    return 'falta: cada paso dice qué tiene que ocurrir, por ejemplo { "clase": "exito" }';
  }
  if (problema.code !== 'invalid_union') return undefined;
  const clases = opcionesDeLaEspera.map(({ shape }) => shape.clase.value);
  return `«clase» tiene que ser ${clases.slice(0, -1).join(', ')} o ${clases.at(-1) ?? ''}`;
}

const expectativa = z.discriminatedUnion('clase', opcionesDeLaEspera, { error: explicarLaEspera });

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
  estado: z.exactOptional(
    z.strictObject({
      perfil: z.string().nullable(),
      megahercios: z.int().nullable(),
      megaherciosPermitidos: z.int().nullable(),
      turbo: z.boolean().nullable(),
      carga: z.number().nullable(),
    }),
  ),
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

const dato: z.ZodType<DatoEnMemoria, DatoEnMemoria> = z.strictObject({
  id: algo,
  nombre: z.string(),
  tipo: z.string(),
  desplazamiento: z.int().nullable(),
  bytes: z.int().min(0).nullable(),
  valor: z.string(),
  representacion: z.string().nullable(),
  get partes() {
    return z.array(dato);
  },
  apuntaA: algo.nullable(),
  estado: z.enum(['sin-inicializar', 'vivo', 'movido', 'terminado']),
});

const marco = z.strictObject({
  id: algo,
  funcion: algo,
  archivo: z.exactOptional(algo),
  linea: z.int().min(1),
  tramo: z.exactOptional(z.strictObject({ desde: z.int(), hasta: z.int() })),
  guardados: z.exactOptional(
    z.array(z.strictObject({ registro: algo, desplazamiento: z.int(), bytes: z.int().min(1) })),
  ),
  datos: z.array(dato),
});

const hilo = z.strictObject({
  id: algo,
  nombre: algo,
  archivo: algo,
  linea: z.int().min(1).nullable(),
  pila: z.array(marco),
});

const instante = z.strictObject({
  hilos: z.tuple([hilo], hilo),
  regiones: z.array(z.strictObject({ id: algo, nombre: algo, queGuarda: algo, datos: z.array(dato) })),
  dinamica: z.array(
    z.strictObject({
      id: algo,
      desplazamiento: z.exactOptional(z.int().min(0)),
      bytes: z.int().min(0).nullable(),
      estado: z.enum(['reservado', 'liberado']),
      contenido: z.array(dato),
    }),
  ),
  devuelto: z.exactOptional(z.strictObject({ marco: algo, valor: algo, apuntaA: algo.nullable() })),
  salida: z.string(),
  comentario: z.string().nullable(),
});

const desenlace = z.discriminatedUnion('clase', [
  z.strictObject({ clase: z.literal('termina'), codigo: z.int().min(0).max(255) }),
  z.strictObject({ clase: z.literal('muere-por'), senal: algo }),
  z.strictObject({ clase: z.literal('se-corta') }),
  z.strictObject({ clase: z.literal('se-bloquea') }),
]);

export const esquemaDeEjecucion = z.strictObject({
  id: idEjemplo,
  huella: algo,
  huellas: z.exactOptional(huellas),
  generado: algo,
  herramientas: z.record(z.string(), z.string()),
  instantes: z.tuple([instante], instante),
  desenlace: z.exactOptional(desenlace),
});

const punto = z.strictObject({
  x: z.union([z.number(), algo]),
  repeticiones: z.tuple([z.number()], z.number()),
});
const serie = z.strictObject({ nombre: algo, puntos: z.tuple([punto], punto) });

export const esquemaDeMedicion = z.strictObject({
  id: idEjemplo,
  huella: algo,
  huellas: z.exactOptional(huellas),
  pregunta: algo,
  magnitud: algo,
  unidad: algo,
  variable: algo,
  entorno: z.strictObject({
    procesador: algo,
    sistema: algo,
    compilador: algo,
    opciones: z.string(),
    aislamiento: algo,
    megahercios: z.exactOptional(z.number().positive()),
    cargaInicial: z.number().nonnegative(),
    fecha: z.iso.date(),
  }),
  series: z.tuple([serie], serie),
  amenazas: textos('di al menos una amenaza'),
});

const idRayosX = z.custom<IdRayosX>(
  (valor) => typeof valor === 'string' && valor.startsWith('rx-'),
  'unos rayos X se nombran «rx-nombre»',
);

const elemento = z.custom<Elemento>(
  (valor) =>
    typeof valor === 'string' &&
    CLASES_DE_ELEMENTO.some((clase) => valor.startsWith(`${clase}:`) && valor.length > clase.length + 1),
  'un elemento se escribe «clase:nombre», como «termino:linea-de-cache»',
);

const arquitecturaDeGpu = z.custom<ArquitecturaDeGpu>(
  (valor) => typeof valor === 'string' && /^sm_\d+[a-z]?$/u.test(valor),
  'una GPU se nombra como en nvcc, «sm_89»',
);

const capaGenerada = z.strictObject({
  id: algo,
  genera: z.enum(CAPAS_GENERABLES),
  compilador: z.exactOptional(z.enum(['gcc', 'clang'])),
  arquitectura: z.exactOptional(z.union([z.enum(ARQUITECTURAS), arquitecturaDeGpu])),
  opciones: z.exactOptional(algo),
  fichas: z.exactOptional(
    z.array(z.string().regex(/^[a-z][\w.]*$/u, 'una ficha se nombra sin el «!», como «tbaa»')).min(1),
  ),
});

const lineaExplicada = z.strictObject({
  texto: algo,
  en: z.exactOptional(algo),
  sigueEn: z.exactOptional(z.array(elemento)),
});

const capaExplicada = z.strictObject({
  id: algo,
  explica: z.enum(PROFUNDIDADES_EXPLICADAS),
  variante: algo,
  categoria: z.enum(CATEGORIAS_EPISTEMICAS),
  cita: z.strictObject({ recurso: algo, lugar: algo }),
  lineas: z
    .array(lineaExplicada)
    .min(1, 'una capa explicada tiene al menos una línea')
    .pipe(z.tuple([lineaExplicada], lineaExplicada)),
});

const nota = z.strictObject({
  capa: algo,
  contiene: algo,
  de: z.exactOptional(algo),
  texto: algo,
  sigueEn: z.exactOptional(z.array(elemento)),
});

export const esquemaDeManifiestoDeRayosX = z.strictObject({
  id: idRayosX,
  titulo: algo,
  archivo: algo,
  region: z.exactOptional(algo),
  capas: z
    .array(capaGenerada)
    .min(1, 'unos rayos X generan al menos una capa')
    .pipe(z.tuple([capaGenerada], capaGenerada)),
  explicadas: z.exactOptional(z.array(capaExplicada)),
  notas: z.exactOptional(z.array(nota)),
});

const tramo = z.strictObject({
  linea: z.int().min(1),
  columna: z.int().min(1),
  lineaFinal: z.int().min(1),
  columnaFinal: z.int().min(1),
});

/** Lo generado. No lleva notas ni capas explicadas: esas se leen del manifiesto cada vez. */
export const esquemaDeCapas = z.strictObject({
  id: idRayosX,
  huella: algo,
  huellas: z.exactOptional(huellas),
  generado: algo,
  herramientas: z.record(z.string(), z.string()),
  capas: z.array(
    z.strictObject({
      id: algo,
      profundidad: z.enum(PROFUNDIDADES),
      variante: algo,
      gramatica: algo,
      procedencia: z.strictObject({ clase: z.literal('generada'), orden: algo }),
      lineas: z.array(z.strictObject({ texto: z.string(), origenes: z.array(tramo) })),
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

export function leerEjecucionGuardada(datos: unknown): Lectura<Ejecucion> {
  const leida = esquemaDeEjecucion.safeParse(datos, enCastellano);
  return leida.success
    ? { bien: true, valor: leida.data }
    : { bien: false, motivo: explicarFallo(leida.error) };
}

export function leerResultado(datos: unknown): Lectura<ResultadoDeEjemplo> {
  const leido = esquemaDeResultado.safeParse(datos, enCastellano);
  return leido.success
    ? { bien: true, valor: leido.data }
    : { bien: false, motivo: explicarFallo(leido.error) };
}

export function leerMedidas(datos: unknown): Lectura<Medicion> {
  const leidas = esquemaDeMedicion.safeParse(datos, enCastellano);
  return leidas.success
    ? { bien: true, valor: leidas.data }
    : { bien: false, motivo: explicarFallo(leidas.error) };
}

export function leerManifiestoDeRayosX(datos: unknown): Lectura<ManifiestoDeRayosX> {
  const leido = esquemaDeManifiestoDeRayosX.safeParse(datos, enCastellano);
  return leido.success
    ? { bien: true, valor: leido.data }
    : { bien: false, motivo: explicarFallo(leido.error) };
}

export function leerCapas(datos: unknown): Lectura<RayosX> {
  const leido = esquemaDeCapas.safeParse(datos, enCastellano);
  return leido.success
    ? { bien: true, valor: leido.data }
    : { bien: false, motivo: explicarFallo(leido.error) };
}
