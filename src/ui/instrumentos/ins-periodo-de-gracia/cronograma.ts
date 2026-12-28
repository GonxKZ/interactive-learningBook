/** Qué trozo se dibuja de cada barra. A lo ancho se cuenta en instantes, y cada uno ocupa una columna entera. */
import { seHanRetirado } from '#dominio/instrumentos/ins-periodo-de-gracia/espera.ts';
import { INSTANTES } from '#dominio/instrumentos/ins-periodo-de-gracia/lecturas.ts';
import type { Lectura } from '#dominio/instrumentos/ins-periodo-de-gracia/lecturas.ts';
import type { Estado } from '#dominio/instrumentos/ins-periodo-de-gracia/motor.ts';

/**
 * - `antes`: lo de antes del cambio, que ya no importa.
 * - `espera`: lo que queda del otro lado del corte, que es lo que hay que esperar.
 * - `nuevos`: lo que se hace con los precios nuevos.
 */
export interface Trozo {
  readonly como: 'antes' | 'espera' | 'nuevos';
  readonly desde: number;
  readonly hasta: number;
}

/** Hasta dónde ha llegado el tiempo: el instante de ahora, entero. */
export const frente = ({ ahora }: Estado): number => ahora + 1;

/** El corte va por la mitad del instante del cambio. Así cuentan los que entran o salen en él. */
export const corte = ({ retirado }: Estado): number => retirado + 0.5;

/** Lo que mide una lectura, esté o no empezada. La que no acaba llega hasta el borde. */
export const extremosDe = ({ desde, hasta }: Lectura): readonly [desde: number, hasta: number] => [
  desde,
  hasta === null ? INSTANTES : hasta + 1,
];

const entre = (como: Trozo['como'], desde: number, hasta: number): readonly Trozo[] =>
  hasta > desde ? [{ como, desde, hasta }] : [];

/** Una barra de lo de antes, partida por el corte si ya ha llegado. */
const partida = (estado: Estado, desde: number, hasta: number): readonly Trozo[] =>
  seHanRetirado(estado)
    ? [
        ...entre('antes', desde, Math.min(hasta, corte(estado))),
        ...entre('espera', Math.max(desde, corte(estado)), hasta),
      ]
    : entre('antes', desde, hasta);

export function trozosDe(estado: Estado, lectura: Lectura): readonly Trozo[] {
  const [desde, hasta] = extremosDe(lectura);
  const llega = Math.min(hasta, frente(estado));
  return desde > estado.retirado ? entre('nuevos', desde, llega) : partida(estado, desde, llega);
}

/** Los precios viejos están desde el principio hasta que se liberan. */
export const trozosDeLosViejos = (estado: Estado): readonly Trozo[] =>
  partida(estado, 0, estado.liberado === null ? frente(estado) : estado.liberado + 1);

export const trozosDeLosNuevos = (estado: Estado): readonly Trozo[] =>
  seHanRetirado(estado) ? entre('nuevos', corte(estado), frente(estado)) : [];

/** El renglón de la última que ha acabado de las que se esperaban, cuando ya se han liberado. */
export function renglonDelUltimo({ lecturas, liberado }: Estado): number | null {
  const ultima = lecturas.find(({ hasta }) => liberado !== null && hasta === liberado);
  if (ultima === undefined) return null;
  return [...new Set(lecturas.map(({ quien }) => quien))].indexOf(ultima.quien);
}
