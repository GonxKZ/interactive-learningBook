/** Cada vez que se calcula un argumento sale una papeleta con lo que ha dado. Aquí se ve cuántas se pueden leer. */
import { conComa } from '#dominio/instrumentos/ins-paso-por-valor-y-por-nombre/motor.ts';
import type { Apunte } from '#dominio/instrumentos/ins-paso-por-valor-y-por-nombre/motor.ts';
import { letrasDe } from '../formas/comun.ts';

export interface Fajo {
  /** Las viejas, de las que solo asoma el canto. */
  readonly cantos: number;
  readonly enteras: readonly string[];
}

/** Las letras que caben en el fajo. Cada papeleta gasta una más, que es su margen. */
const CABEN = 8;
const CANTOS = 10;

export function enFajo(apuntes: readonly Apunte[]): Fajo {
  const textos = apuntes.map(({ valor, sitio }) => sitio ?? conComa(valor));
  let gasto = 0;
  let primera = textos.length;
  while (primera > 0) {
    gasto += letrasDe(textos[primera - 1] ?? '') + 1;
    if (gasto > CABEN && primera < textos.length) break;
    primera -= 1;
  }
  return { cantos: Math.min(CANTOS, primera), enteras: textos.slice(primera) };
}
