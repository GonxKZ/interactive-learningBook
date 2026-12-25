/**
 * Para un mando que actúa sobre lo último que se ha tocado. Al pulsarlo se cierra la ficha de esa pieza, así que hay que
 * acordarse de cuál era.
 */
import { useState } from 'react';
import type { Reparte } from '../formas/comun.ts';

export interface Tocable {
  readonly nombre: string;
  /** Las piezas con las que se toca: la suya y sus partes. */
  readonly piezas: readonly string[];
}

/**
 * Los últimos que se han tocado, el más reciente delante. Los que ya no están se olvidan, y si faltan se completa con los
 * primeros de la lista.
 */
export function useUltimosTocados(
  unos: readonly Tocable[],
  pieza: Reparte,
  cuantos: number,
): readonly string[] {
  const [recordados, recordar] = useState<readonly string[]>([]);
  const tocado = unos.find(({ piezas }) => piezas.some((id) => pieza(id)['data-elegida'] !== undefined));
  if (tocado !== undefined && tocado.nombre !== recordados[0]) {
    recordar([tocado.nombre, ...recordados.filter((nombre) => nombre !== tocado.nombre)].slice(0, cuantos));
  }
  const nombres = unos.map(({ nombre }) => nombre);
  const siguen = recordados.filter((nombre) => nombres.includes(nombre));
  return [...siguen, ...nombres.filter((nombre) => !siguen.includes(nombre))].slice(0, cuantos);
}

/** El último que se ha tocado y, si ninguno o ya no está, el primero. */
export const useUltimoTocado = (unos: readonly Tocable[], pieza: Reparte): string | undefined =>
  useUltimosTocados(unos, pieza, 1)[0];
