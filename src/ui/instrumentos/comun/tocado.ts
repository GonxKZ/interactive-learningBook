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

/** El último que se ha tocado y, si ninguno o ya no está, el primero. */
export function useUltimoTocado(unos: readonly Tocable[], pieza: Reparte): string | undefined {
  const [recordado, recordar] = useState<string | null>(null);
  const tocado = unos.find(({ piezas }) => piezas.some((id) => pieza(id)['data-elegida'] !== undefined));
  if (tocado !== undefined && tocado.nombre !== recordado) recordar(tocado.nombre);
  return (unos.find(({ nombre }) => nombre === recordado) ?? unos[0])?.nombre;
}
