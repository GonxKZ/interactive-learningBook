/** En qué fila va cada línea de la función, y por dónde pasa el camino cuando algo falla. */
import { RECURSOS } from '#dominio/instrumentos/ins-caminos-de-salida/estado.ts';
import type {
  Configuracion,
  Estado,
  Llamada,
  Recurso,
} from '#dominio/instrumentos/ins-caminos-de-salida/estado.ts';
import { llamadasDe, porDevolver } from '#dominio/instrumentos/ins-caminos-de-salida/programa.ts';

export interface Filas {
  readonly deLlamada: (cual: Llamada) => number;
  /** La que dice de quién es la limpieza. */
  readonly rotulo: number;
  readonly deLimpieza: (cual: Recurso) => number;
  readonly salida: number;
}

/** Contadas desde 1, como en la rejilla. */
export function filasDe(configuracion: Configuracion): Filas {
  const llamadas = llamadasDe(configuracion);
  const rotulo = llamadas.length + 1;
  return {
    deLlamada: (cual) => llamadas.indexOf(cual) + 1,
    rotulo,
    deLimpieza: (cual) => rotulo + 1 + RECURSOS.indexOf(cual),
    salida: rotulo + RECURSOS.length + 1,
  };
}

export interface Camino {
  readonly desde: number;
  readonly hasta: number;
  /** Con una excepción, si nadie la espera, se sale sin pasar por nada. */
  readonly deGolpe: boolean;
}

/** De la línea que falla a la primera que limpia, o a la salida. Es el mismo aunque ya se haya empezado a limpiar. */
export function caminoDe(estado: Estado): Camino | null {
  const { salePor, version, devueltos } = estado;
  if (salePor === null || salePor === 'final') return null;
  const { deLlamada, deLimpieza, salida } = filasDe(estado);
  const primera = devueltos[0] ?? porDevolver(estado)[0];
  return {
    desde: deLlamada(salePor),
    hasta: primera === undefined ? salida : deLimpieza(primera),
    deGolpe: salePor === 'avisar' && version !== 'objetos',
  };
}
