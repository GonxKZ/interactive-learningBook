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

export function vecinaHacia(piezas: readonly CajaDePieza[], desde: IdPieza, rumbo: Rumbo): IdPieza | null {
  const partida = piezas.find(({ id }) => id === desde);
  if (partida === undefined) return null;
  const salida = centro(partida);
  const horizontal = rumbo === 'izquierda' || rumbo === 'derecha';
  const signo = rumbo === 'derecha' || rumbo === 'abajo' ? 1 : -1;
  let mejor: { readonly id: IdPieza; readonly coste: number } | null = null;
  for (const pieza of piezas) {
    if (pieza.id === desde) continue;
    const llegada = centro(pieza);
    const [x, y] = [llegada.x - salida.x, llegada.y - salida.y];
    const avance = signo * (horizontal ? x : y);
    if (avance < 1) continue;
    const coste = avance + DESVIO * Math.abs(horizontal ? y : x);
    if (mejor === null || coste < mejor.coste) mejor = { id: pieza.id, coste };
  }
  return mejor?.id ?? null;
}
