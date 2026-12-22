/**
 * Los casos del contraste de `lab11/anillo`, siempre los mismos para la misma semilla. Los usan el
 * programa que pregunta a libmemcached y la prueba que compara el motor con lo que contestó.
 */
import { createHash } from 'node:crypto';
import { crearAzar, tirarEntero } from '#dominio/azar/azar.ts';
import {
  circuloDe,
  posicionDe,
  servidoresPorResto,
  sucesor,
} from '#dominio/laboratorios/lab11/anillo/reparto.ts';
import type { Reparto } from '#dominio/laboratorios/lab11/anillo/estado.ts';

export const SEMILLA = 20_261_222;
export const CASOS = 3000;
/** Cada huella resume las respuestas de estos casos seguidos. */
export const CASOS_POR_HUELLA = 20;
/** Los que pone libmemcached en su reparto consistente. */
export const PUNTOS = 100;

export interface Caso {
  readonly reparto: Reparto;
  readonly servidores: readonly string[];
  readonly primera: number;
  readonly cuantas: number;
}

export function casos(): readonly Caso[] {
  let azar = crearAzar(SEMILLA);
  const entero = (minimo: number, maximo: number): number => {
    const tirada = tirarEntero(azar, minimo, maximo);
    ({ azar } = tirada);
    return tirada.valor;
  };
  return Array.from({ length: CASOS }, (_, numero): Caso => {
    const servidores = new Set<string>();
    const total = entero(1, 12);
    while (servidores.size < total) servidores.add(`s${entero(0, 99_999)}.ejemplo`);
    return {
      reparto: numero % 3 === 2 ? 'resto' : 'circulo',
      servidores: [...servidores],
      primera: entero(0, 1_000_000),
      cuantas: 400,
    };
  });
}

/** El índice del servidor de cada foto según el modelo, separados por espacios como los escribe `referencia.c`. */
export function respuestaDelModelo({ reparto, servidores, primera, cuantas }: Caso): string {
  const circulo = circuloDe(servidores.map((id) => ({ id, colocados: PUNTOS })));
  return Array.from({ length: cuantas }, (_, orden) => {
    const posicion = posicionDe(`foto-${primera + orden}`);
    const quien =
      reparto === 'circulo'
        ? circulo[sucesor(circulo, posicion)]?.servidor
        : servidoresPorResto(servidores, posicion, 1)[0];
    return servidores.indexOf(quien ?? '');
  }).join(' ');
}

/** Una huella de 16 cifras por cada tanda de casos. */
export function huellas(respuestas: readonly string[]): readonly string[] {
  return Array.from({ length: Math.ceil(respuestas.length / CASOS_POR_HUELLA) }, (_, tanda) =>
    createHash('sha256')
      .update(respuestas.slice(tanda * CASOS_POR_HUELLA, (tanda + 1) * CASOS_POR_HUELLA).join('\n'))
      .digest('hex')
      .slice(0, 16),
  );
}
