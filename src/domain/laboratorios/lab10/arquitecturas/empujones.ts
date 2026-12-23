/**
 * Lo que se empujan las partículas antes de moverse. Es la misma cuenta para todos los programas, la de
 * `modelo.ts`, y no entra en la comparación: cada uno da sus posiciones y recibe sus fuerzas, como en
 * `vecinas.cpp`.
 */
import { bitsDeFloat } from '../../../particulas/binario32.ts';
import {
  calcularFuerzas,
  celdasPorLadoDe,
  ladoDeCaja,
  ordenarPorCeldas,
} from '../../../particulas/modelo.ts';
import type { Disposicion } from './disposicion.ts';
import { particulasDe } from './programas.ts';
import type { Memoria } from './programas.ts';

/** Los identificadores en el orden en que el modelo guarda las partículas. Cada reparto parte del anterior. */
export type Orden = readonly number[];

export const ordenDePartida = (cuantas: number): Orden => Array.from({ length: cuantas }, (_, id) => id);

/** Escribe en la memoria del programa la fuerza que recibe cada partícula. */
export function empujar(
  disposicion: Disposicion,
  memoria: Memoria,
  orden: Orden,
): { readonly memoria: Memoria; readonly orden: Orden } {
  const suyas = particulasDe(disposicion, memoria);
  const enOrden = orden.flatMap((id) => suyas[id] ?? []);
  const rejilla = ordenarPorCeldas(enOrden, celdasPorLadoDe(ladoDeCaja(suyas.length)));
  const palabras = [...memoria];
  for (const { sobre, fx, fy } of calcularFuerzas(rejilla)) {
    const ficha = disposicion.fichas[sobre.id];
    if (ficha === undefined) continue;
    palabras[(ficha.fx - disposicion.base) / 4] = bitsDeFloat(fx);
    palabras[(ficha.fy - disposicion.base) / 4] = bitsDeFloat(fy);
  }
  return { memoria: palabras, orden: rejilla.ordenadas.map(({ id }) => id) };
}
