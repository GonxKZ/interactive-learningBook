/**
 * Una historia inventada y pequeña para las pruebas. No copia nada del grafo de la biblioteca: los
 * nombres son letras y los textos dicen de qué hito son, para que un fallo se lea sin buscar.
 */
import type { IdArista, IdCarpeta, IdHito } from '../../compartido/identificadores.ts';
import type { Arista, Hipergrafo, Hito, TipoDeArista } from '../hipergrafo.ts';

export function hito(id: IdHito, anio: number, arco = 'hilo', carpetas: readonly IdCarpeta[] = []): Hito {
  return {
    id,
    anio,
    aniosDeSusFuentes: { desde: anio, hasta: anio },
    fechas: {},
    titulo: `Título de ${id}`,
    era: `${anio}-${anio}: Era de prueba`,
    arco,
    carpetas,
    recursos: [],
    problemaPrevio: `Problema que había antes de ${id}`,
    mecanismo: `Mecanismo de ${id}`,
    queResolvio: `Lo que resolvió ${id}`,
    nuevoLimite: `Límite que dejó ${id}`,
  };
}

export function arista(
  id: IdArista,
  desde: Arista['desde'],
  hacia: Arista['hacia'],
  tipo: TipoDeArista = 'problem_to_solution',
  porQue = `Por qué ${desde} lleva a ${hacia}`,
): Arista {
  return { id, tipo, desde, hacia, porQue };
}

export function grafo(hitos: readonly Hito[], aristas: readonly Arista[]): Hipergrafo {
  return { hitos, aristas, hiperaristas: [], rutas: [], carpetas: [] };
}

/**
 * Ocho hitos con todo lo raro que tiene la historia de verdad:
 *
 *     a(1950) → b(1960) → c(1970)       cadena del hilo «x»
 *     d(1955) ⇢ c                       influencia desde el hilo «y»
 *     c → e(1965)                       un vínculo que va hacia atrás en el tiempo
 *     f(1980)                           un hito sin vínculos
 *     g(1990) ⇄ h(1990)                 dos hitos que se señalan entre sí
 *
 * Y una arista entre carpetas, que no pertenece a la historia de los hitos.
 */
export const HISTORIA = grafo(
  [
    hito('ms-1960-b', 1960, 'x'),
    hito('ms-1950-a', 1950, 'x'),
    hito('ms-1970-c', 1970, 'x'),
    hito('ms-1955-d', 1955, 'y'),
    hito('ms-1965-e', 1965, 'y'),
    hito('ms-1980-f', 1980, 'z'),
    hito('ms-1990-g', 1990, 'z'),
    hito('ms-1990-h', 1990, 'z'),
  ],
  [
    arista('e-001', 'ms-1950-a', 'ms-1960-b'),
    arista('e-002', 'ms-1960-b', 'ms-1970-c'),
    arista('e-003', 'ms-1955-d', 'ms-1970-c', 'historical_influence'),
    arista('e-004', 'ms-1970-c', 'ms-1965-e', 'memory_hardware_link'),
    arista('e-005', 'ms-1990-g', 'ms-1990-h', 'cross_language_contrast'),
    arista('e-006', 'ms-1990-h', 'ms-1990-g'),
    arista('e-007', '01_fundamentos_calculo_y_maquina', '02_cpu_caches_y_transferencia', 'prerequisite'),
  ],
);
