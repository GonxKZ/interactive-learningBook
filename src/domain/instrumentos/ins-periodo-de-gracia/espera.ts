/** Cuándo se pueden liberar los precios viejos, y por quién se espera. */
import { estabaEn, estaDentro, haAcabado } from './lecturas.ts';
import type { Lectura } from './lecturas.ts';

/** A quién espera quien ha retirado: a los que estaban dentro en ese momento, o a que no quede nadie. */
export type Manera = 'los-que-estaban' | 'nadie-dentro';

export interface Momento {
  readonly lecturas: readonly Lectura[];
  /** En qué instante se cambian los precios. */
  readonly retirado: number;
  readonly manera: Manera;
  /** El instante por el que se va. Lo que ocurre en él ya ha ocurrido. */
  readonly ahora: number;
}

export const seHanRetirado = ({ ahora, retirado }: Momento): boolean => ahora >= retirado;

/** Las lecturas que faltan por acabar para poder liberar. */
export const porAcabar = ({ lecturas, manera, retirado, ahora }: Momento): readonly Lectura[] =>
  lecturas.filter((lectura) =>
    manera === 'nadie-dentro'
      ? estaDentro(lectura, ahora)
      : estabaEn(lectura, retirado) && !haAcabado(lectura, ahora),
  );

/** El siguiente instante en el que ocurre algo. */
export function elSiguiente({ lecturas, retirado, ahora }: Momento): number | null {
  const extremos = lecturas.flatMap(({ desde, hasta }) => (hasta === null ? [desde] : [desde, hasta]));
  const quedan = [retirado, ...extremos].filter((instante) => instante > ahora);
  return quedan.length === 0 ? null : Math.min(...quedan);
}
