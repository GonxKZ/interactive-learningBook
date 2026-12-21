/**
 * Identificadores del libro.
 *
 * Los que llevan prefijo (`ms-`, `lam-`, `ins-`…) son plantillas de literales: el compilador impide
 * pasar un hito donde se espera una lámina. Obras, capítulos, términos y piezas no lo llevan y para el
 * compilador son texto corriente; que existan se comprueba al construir.
 */

/** Lo asigna el catálogo de la biblioteca. No sigue un patrón único. */
export type IdRecurso = string;
/**
 * Nombre estable de un capítulo, único en todo el libro: «memoria-virtual». No dice en qué lugar está:
 * el orden lo decide el plan. Así, insertar o mover un capítulo no cambia ninguna referencia.
 */
export type IdCapitulo = string;
/** Apartado de un capítulo: «memoria-virtual#dos-niveles». */
export type IdSeccion = `${IdCapitulo}#${string}`;
/** Ejemplo ejecutable: «procesos/copia-en-escritura» es la carpeta `ejemplos/procesos/copia-en-escritura`. */
export type IdEjemplo = `${IdCapitulo}/${string}`;
/** Término de la ontología: «linea-de-cache». */
export type IdTermino = string;
/**
 * Nombre estable de una pieza dentro de su lámina o de su simulación. Tampoco dice dónde está: un
 * objeto que pasa de la generación joven a la vieja sigue siendo el mismo objeto.
 */
export type IdPieza = string;

export type IdHito = `ms-${string}`;
export type IdHiperarista = `he-${string}`;
export type IdRuta = `track-${string}`;
export type IdArista = `e-${string}`;
export type IdRayosX = `rx-${string}`;
export type IdLamina = `lam-${string}`;
export type IdDiseccion = `dis-${string}`;
export type IdSecuencia = `sec-${string}`;
export type IdEcuacion = `ec-${string}`;
/** Simulación pequeña, propia de un capítulo. Es una sola mesa, con el mismo contrato que las de un laboratorio. */
export type IdInstrumento = `ins-${string}`;

/** Lugar exacto de una obra del catálogo en el que se apoya una afirmación. */
export interface Cita {
  readonly recurso: IdRecurso;
  /** Apartado, página, tabla o teorema: «§6.7.3», «cap. 4, p. 112», «Table 4-15». */
  readonly lugar: string;
}

export const VOLUMENES = [1, 2, 3, 4, 5, 6, 7, 8] as const;
export type NumeroDeVolumen = (typeof VOLUMENES)[number];

export const LABORATORIOS = [
  'lab01',
  'lab02',
  'lab03',
  'lab04',
  'lab05',
  'lab06',
  'lab07',
  'lab08',
  'lab09',
  'lab10',
  'lab11',
  'lab12',
] as const;
export type IdLaboratorio = (typeof LABORATORIOS)[number];
/**
 * Una de las mesas de un laboratorio: «lab02/cache» es la carpeta `lab02/cache/`. Cada mesa tiene su motor,
 * sus escenas y su vista. El plan y los capítulos nombran el laboratorio, nunca la mesa.
 */
export type IdMesa = `${IdLaboratorio}/${string}`;
/** Lo que tiene un motor propio: una mesa de un laboratorio o un instrumento. */
export type IdMotor = IdMesa | IdInstrumento;

export const MITOS = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21] as const;
export type IdMito = (typeof MITOS)[number];

export const CARPETAS = [
  '00_fuentes_origen',
  '01_fundamentos_calculo_y_maquina',
  '02_cpu_caches_y_transferencia',
  '03_sistema_operativo_y_memoria_virtual',
  '04_ontologia_y_gestion_de_memoria',
  '05_historia_y_evolucion_de_lenguajes',
  '06_sintaxis_semantica_y_compiladores',
  '07_c_y_cpp_estandares_y_modelo_de_objetos',
  '08_tipado_estatico_genericos_y_metaprogramacion',
  '09_paradigmas_java_gc_y_python',
  '10_rust_ownership_y_seguridad_de_memoria',
  '11_estructuras_de_datos_y_layout',
  '12_concurrencia_paralelismo_y_modelos_de_memoria',
  '13_optimizacion_verificable_y_simd',
  '14_sistemas_embebidos_y_bare_metal',
  '15_videojuegos_motores_dod_y_ecs',
  '16_patrones_diseno_y_arquitectura_sistemas',
  '17_gpu_cuda_y_computacion_heterogenea',
] as const;
export type IdCarpeta = (typeof CARPETAS)[number];

/** Bloques temáticos del encargo original. */
export const BLOQUES = [
  'A',
  'B',
  'C',
  'D',
  'E',
  'F',
  'G',
  'H',
  'I',
  'J',
  'K',
  'L',
  'M',
  'N',
  'O',
  'P',
  'Q',
  'R',
  'S',
  'T',
] as const;
export type Bloque = (typeof BLOQUES)[number];

/** Secciones de la conversación de origen sobre tipado estático y genéricos: de la 1 a la 49. */
export const TOTAL_SECCIONES_DE_ORIGEN = 49;

const PATRON_NOMBRE_ESTABLE = /^[a-z][a-z0-9]*(?:-[a-z0-9]+)*$/u;

/** Forma de los nombres que elegimos nosotros: minúsculas sin tildes y palabras unidas por guiones. */
export function esNombreEstable(valor: string): boolean {
  return PATRON_NOMBRE_ESTABLE.test(valor);
}

export function esIdLaboratorio(valor: string): valor is IdLaboratorio {
  return LABORATORIOS.some((id) => id === valor);
}

export function esIdMesa(valor: string): valor is IdMesa {
  const barra = valor.indexOf('/');
  return barra !== -1 && esIdLaboratorio(valor.slice(0, barra)) && esNombreEstable(valor.slice(barra + 1));
}

export function esIdInstrumento(valor: string): valor is IdInstrumento {
  return valor.startsWith('ins-') && esNombreEstable(valor);
}

export function esIdMito(valor: number): valor is IdMito {
  return MITOS.some((id) => id === valor);
}

export function esIdCarpeta(valor: string): valor is IdCarpeta {
  return CARPETAS.some((id) => id === valor);
}

export function esIdHito(valor: string): valor is IdHito {
  return valor.startsWith('ms-') && valor.length > 3;
}
