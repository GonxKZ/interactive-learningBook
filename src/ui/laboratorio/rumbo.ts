/** Qué pieza hay al lado de otra en el dibujo, para recorrerlo con las flechas del teclado. */
import type { IdPieza } from '#dominio/compartido/identificadores.ts';

export type Rumbo = 'arriba' | 'abajo' | 'izquierda' | 'derecha';

export interface CajaDePieza {
  readonly id: IdPieza;
  readonly x: number;
  readonly y: number;
  readonly ancho: number;
  readonly alto: number;
}

/** Cuánto cuesta desviarse, frente a avanzar: con 3, gana la que está enfrente aunque quede más lejos. */
const DESVIO = 3;

const centro = ({ x, y, ancho, alto }: CajaDePieza) => ({ x: x + ancho / 2, y: y + alto / 2 });

interface Candidata {
  readonly id: IdPieza;
  readonly coste: number;
}

const masBarata = (candidatas: readonly Candidata[]): IdPieza | null =>
  candidatas.reduce<Candidata | null>(
    (mejor, una) => (mejor === null || una.coste < mejor.coste ? una : mejor),
    null,
  )?.id ?? null;

const contiene = (fuera: CajaDePieza, dentro: CajaDePieza): boolean =>
  fuera.x <= dentro.x &&
  fuera.y <= dentro.y &&
  fuera.x + fuera.ancho >= dentro.x + dentro.ancho &&
  fuera.y + fuera.alto >= dentro.y + dentro.alto;

/**
 * La pieza más cercana hacia ese lado. Hacia la derecha o hacia abajo se entra antes en las partes de una pieza
 * que en lo que hay fuera, y hacia la izquierda o hacia arriba se sale de ellas, aunque estén justo en su
 * centro. De dos cajas iguales, la de fuera es la que va antes en la lista.
 */
export function vecinaHacia(piezas: readonly CajaDePieza[], desde: IdPieza, rumbo: Rumbo): IdPieza | null {
  const lugar = piezas.findIndex(({ id }) => id === desde);
  const partida = piezas[lugar];
  if (partida === undefined) return null;
  const horizontal = rumbo === 'izquierda' || rumbo === 'derecha';
  const signo = rumbo === 'derecha' || rumbo === 'abajo' ? 1 : -1;
  const salida = centro(partida);
  const partes: Candidata[] = [];
  const otras: Candidata[] = [];
  for (const [otro, pieza] of piezas.entries()) {
    if (otro === lugar) continue;
    const { id } = pieza;
    const fuera = contiene(pieza, partida) && !(contiene(partida, pieza) && otro > lugar);
    const dentro = !fuera && contiene(partida, pieza);
    if (dentro || fuera) {
      const coste = Math.abs(horizontal ? pieza.x - partida.x : pieza.y - partida.y);
      if (dentro && signo === 1) partes.push({ id, coste });
      if (fuera && signo === -1) otras.push({ id, coste });
      continue;
    }
    const llegada = centro(pieza);
    const [x, y] = [llegada.x - salida.x, llegada.y - salida.y];
    const avance = signo * (horizontal ? x : y);
    if (avance >= 1) otras.push({ id, coste: avance + DESVIO * Math.abs(horizontal ? y : x) });
  }
  return masBarata(partes.length > 0 ? partes : otras);
}

/**
 * La siguiente o la anterior en el orden del dibujo. Con las flechas puede quedar alguna sin alcanzar, según
 * cómo estén colocadas; así se llega a todas.
 */
export function vecinaEnOrden(piezas: readonly IdPieza[], desde: IdPieza, sentido: 1 | -1): IdPieza | null {
  const lugar = piezas.indexOf(desde);
  return lugar === -1 ? null : (piezas[lugar + sentido] ?? null);
}
