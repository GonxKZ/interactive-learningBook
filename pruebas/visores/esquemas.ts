/**
 * Esquemas de los datos de prueba de los visores, uno por tipo de `src/domain/evidencia/evidencia.ts`.
 *
 * Los resultados de `pruebas/visores/` salen de ejecutar los programas de verdad, y aun así se
 * comprueban al leerlos: un campo mal escrito en un manifiesto o un generador que se equivoca tienen
 * que detener la construcción, no llegar a una página. Las asignaciones del final obligan al compilador a
 * confirmar que cada esquema produce exactamente el tipo del dominio.
 */
import { z } from 'zod';
import { CLASES_DE_ELEMENTO } from '#dominio/conexiones/conexiones.ts';
import { CATEGORIAS_EPISTEMICAS } from '#dominio/epistemologia/categoria.ts';
import { PROFUNDIDADES } from '#dominio/evidencia/evidencia.ts';
import type {
  DatoEnMemoria,
  Ejecucion,
  ManifiestoDeEjemplo,
  Medicion,
  RayosX,
  ResultadoDeEjemplo,
} from '#dominio/evidencia/evidencia.ts';

const texto = z.string();
const noVacio = z.string().min(1);
const idEjemplo = z.templateLiteral([z.string().min(1), '/', z.string().min(1)]);
const idRayosX = z.templateLiteral(['rx-', z.string().min(1)]);
const elemento = z.templateLiteral([z.enum(CLASES_DE_ELEMENTO), ':', z.string().min(1)]);
const herramientas = z.record(z.string(), z.string());
const entero = z.number().int();

const salidaEsperada = z.union([z.strictObject({ contiene: noVacio }), z.strictObject({ patron: noVacio })]);

const expectativa = z.discriminatedUnion('clase', [
  z.strictObject({ clase: z.literal('exito'), salida: z.exactOptional(salidaEsperada) }),
  z.strictObject({ clase: z.literal('avisa'), diagnostico: noVacio }),
  z.strictObject({ clase: z.literal('no-compila'), diagnostico: noVacio }),
  z.strictObject({ clase: z.literal('no-enlaza'), diagnostico: noVacio }),
  z.strictObject({
    clase: z.literal('termina-con'),
    codigo: entero,
    salida: z.exactOptional(salidaEsperada),
  }),
  z.strictObject({
    clase: z.literal('muere-por'),
    senal: z.enum(['SIGSEGV', 'SIGABRT', 'SIGBUS', 'SIGILL', 'SIGFPE', 'SIGTRAP']),
  }),
  z.strictObject({
    clase: z.literal('detectado-por'),
    herramienta: z.enum(['address', 'undefined', 'thread', 'memory', 'leak', 'valgrind', 'miri']),
    aviso: noVacio,
  }),
]);

/** Cómo seguir un ejemplo con el depurador: `ConfiguracionDeEjecucion`. */
export const esquemaDeConfiguracionDeEjecucion = z.strictObject({
  lenguaje: z.enum(['c', 'cpp', 'rust', 'python', 'java']),
  preparar: z.exactOptional(noVacio),
  programa: noVacio,
  funciones: z.exactOptional(z.array(noVacio)),
  region: z.exactOptional(noVacio),
  instantes: z.exactOptional(z.int().min(1).max(5000)),
  comentarios: z.exactOptional(
    z.array(z.strictObject({ en: noVacio, archivo: z.exactOptional(noVacio), texto: noVacio })),
  ),
});

export const esquemaDeManifiesto = z.strictObject({
  id: idEjemplo,
  titulo: noVacio,
  archivos: z.tuple([noVacio], noVacio),
  pasos: z.tuple(
    [z.strictObject({ id: noVacio, titulo: noVacio, orden: noVacio, espera: expectativa })],
    z.strictObject({ id: noVacio, titulo: noVacio, orden: noVacio, espera: expectativa }),
  ),
  determinista: z.boolean(),
  ejecucion: z.exactOptional(esquemaDeConfiguracionDeEjecucion),
});

export const esquemaDeResultado = z.strictObject({
  id: idEjemplo,
  huella: z.string().regex(/^[0-9a-f]{64}$/u),
  ejecutado: noVacio,
  herramientas,
  pasos: z.array(
    z.strictObject({
      id: noVacio,
      orden: noVacio,
      codigoDeSalida: entero.nullable(),
      senal: z.string().nullable(),
      salida: texto,
      errores: texto,
    }),
  ),
});

const estadoDeDato = z.enum(['sin-inicializar', 'vivo', 'movido', 'terminado']);

export const esquemaDeDato: z.ZodType<DatoEnMemoria> = z.strictObject({
  id: noVacio,
  nombre: texto,
  tipo: texto,
  desplazamiento: entero,
  bytes: entero.nonnegative(),
  valor: texto,
  representacion: texto.nullable(),
  get partes() {
    return z.array(esquemaDeDato);
  },
  apuntaA: noVacio.nullable(),
  estado: estadoDeDato,
});

const marco = z.strictObject({
  id: noVacio,
  funcion: noVacio,
  archivo: z.exactOptional(noVacio),
  linea: entero.positive(),
  tramo: z.exactOptional(z.strictObject({ desde: entero, hasta: entero })),
  guardados: z.exactOptional(
    z.array(z.strictObject({ registro: noVacio, desplazamiento: entero, bytes: entero.positive() })),
  ),
  datos: z.array(esquemaDeDato),
});

const hilo = z.strictObject({
  id: noVacio,
  nombre: noVacio,
  archivo: noVacio,
  linea: entero.positive().nullable(),
  pila: z.array(marco),
});

const instante = z.strictObject({
  hilos: z.tuple([hilo], hilo),
  regiones: z.array(
    z.strictObject({ id: noVacio, nombre: noVacio, queGuarda: noVacio, datos: z.array(esquemaDeDato) }),
  ),
  dinamica: z.array(
    z.strictObject({
      id: noVacio,
      desplazamiento: z.exactOptional(entero.nonnegative()),
      bytes: entero.nonnegative(),
      estado: z.enum(['reservado', 'liberado']),
      contenido: z.array(esquemaDeDato),
    }),
  ),
  devuelto: z.exactOptional(
    z.strictObject({ marco: noVacio, valor: texto, apuntaA: noVacio.nullable() }),
  ),
  salida: texto,
  comentario: texto.nullable(),
});

export const esquemaDeEjecucion = z.strictObject({
  id: idEjemplo,
  huella: z.string().regex(/^[0-9a-f]{64}$/u),
  generado: noVacio,
  herramientas,
  instantes: z.tuple([instante], instante),
  desenlace: z.exactOptional(
    z.discriminatedUnion('clase', [
      z.strictObject({ clase: z.literal('termina'), codigo: entero }),
      z.strictObject({ clase: z.literal('muere-por'), senal: noVacio }),
      z.strictObject({ clase: z.literal('se-corta') }),
    ]),
  ),
});

const tramo = z.strictObject({
  linea: entero.positive(),
  columna: entero.positive(),
  lineaFinal: entero.positive(),
  columnaFinal: entero.positive(),
});

const procedencia = z.discriminatedUnion('clase', [
  z.strictObject({ clase: z.literal('generada'), orden: noVacio }),
  z.strictObject({
    clase: z.literal('explicada'),
    categoria: z.enum(CATEGORIAS_EPISTEMICAS),
    cita: z.strictObject({ recurso: noVacio, lugar: noVacio }),
  }),
]);

export const esquemaDeRayosX = z.strictObject({
  id: idRayosX,
  huella: z.string().regex(/^[0-9a-f]{64}$/u),
  generado: noVacio,
  herramientas,
  capas: z.array(
    z.strictObject({
      id: noVacio,
      profundidad: z.enum(PROFUNDIDADES),
      variante: noVacio,
      gramatica: noVacio,
      procedencia,
      lineas: z.array(
        z.strictObject({
          texto,
          origenes: z.array(tramo),
          nota: z.exactOptional(noVacio),
          sigueEn: z.exactOptional(z.array(elemento)),
        }),
      ),
    }),
  ),
});

const punto = z.strictObject({
  x: z.union([z.number(), noVacio]),
  repeticiones: z.tuple([z.number()], z.number()),
});

export const esquemaDeMedicion = z.strictObject({
  id: idEjemplo,
  huella: z.string().regex(/^[0-9a-f]{64}$/u),
  pregunta: noVacio,
  magnitud: noVacio,
  unidad: noVacio,
  variable: noVacio,
  entorno: z.strictObject({
    procesador: noVacio,
    sistema: noVacio,
    compilador: noVacio,
    opciones: noVacio,
    aislamiento: noVacio,
    cargaInicial: z.number().nonnegative(),
    fecha: noVacio,
  }),
  series: z.tuple(
    [z.strictObject({ nombre: noVacio, puntos: z.tuple([punto], punto) })],
    z.strictObject({ nombre: noVacio, puntos: z.tuple([punto], punto) }),
  ),
  amenazas: z.tuple([noVacio], noVacio),
});

// Si un esquema se aparta del tipo del dominio, estas líneas dejan de compilar.
export const esManifiesto: (dato: z.infer<typeof esquemaDeManifiesto>) => ManifiestoDeEjemplo = (dato) =>
  dato;
export const esResultado: (dato: z.infer<typeof esquemaDeResultado>) => ResultadoDeEjemplo = (dato) => dato;
export const esEjecucion: (dato: z.infer<typeof esquemaDeEjecucion>) => Ejecucion = (dato) => dato;
export const esRayosX: (dato: z.infer<typeof esquemaDeRayosX>) => RayosX = (dato) => dato;
export const esMedicion: (dato: z.infer<typeof esquemaDeMedicion>) => Medicion = (dato) => dato;
