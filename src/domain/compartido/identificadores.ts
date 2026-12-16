/**
 * Identificadores del libro.
 *
 * Los que tienen forma propia son plantillas de literales: el compilador impide pasar un hito donde
 * se espera una ruta. Los recursos del catálogo conservan el identificador de su origen, que no sigue
 * un patrón único; su existencia se comprueba al construir.
 */

export type IdRecurso = string;
export type IdHito = `ms-${string}`;
export type IdHiperarista = `he-${string}`;
export type IdRuta = `track-${string}`;
export type IdArista = `e-${string}`;
export type IdRayosX = `rx-${string}`;
export type IdLamina = `lam-${string}`;
export type IdDiseccion = `dis-${string}`;
export type IdSecuencia = `sec-${string}`;
export type IdEcuacion = `ec-${string}`;
/** Simulación pequeña, propia de un capítulo, con el mismo contrato que un laboratorio. */
export type IdInstrumento = `ins-${string}`;
/** Término de la ontología, en minúsculas y con guiones: «linea-de-cache». */
export type IdTermino = string;
/** Ejemplo ejecutable: «v2-c06/copia-en-escritura» es la carpeta `ejemplos/v2-c06/copia-en-escritura`. */
export type IdEjemplo = `${IdCapitulo}/${string}`;

/** Lugar exacto de una obra del catálogo en el que se apoya una afirmación. */
export interface Cita {
  readonly recurso: IdRecurso;
  /** Apartado, página, tabla o teorema: «§6.7.3», «cap. 4, p. 112», «Table 4-15». */
  readonly lugar: string;
}

export const VOLUMENES = [1, 2, 3, 4, 5, 6, 7, 8] as const;
export type NumeroDeVolumen = (typeof VOLUMENES)[number];
export type IdCapitulo = `v${NumeroDeVolumen}-c${string}`;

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
export type IdMotor = IdLaboratorio | IdInstrumento;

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

const PATRON_CAPITULO = /^v[1-8]-c\d{2}$/u;

export function esIdCapitulo(valor: string): valor is IdCapitulo {
  return PATRON_CAPITULO.test(valor);
}

export function esIdLaboratorio(valor: string): valor is IdLaboratorio {
  return LABORATORIOS.some((id) => id === valor);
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

/** Volumen al que pertenece un capítulo, deducido de su identificador. */
export function volumenDe(id: IdCapitulo): NumeroDeVolumen {
  const volumen = VOLUMENES.find((numero) => id.startsWith(`v${numero}-`));
  if (volumen === undefined) throw new RangeError(`Capítulo sin volumen reconocible: ${id}`);
  return volumen;
}
