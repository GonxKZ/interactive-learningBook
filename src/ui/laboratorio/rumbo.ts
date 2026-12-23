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

/** Lo que tienen que compartir dos piezas para estar una enfrente de otra. Una raya en común no basta. */
const ENFRENTE = 1;

const seEnfrentan = (una: CajaDePieza, otra: CajaDePieza, horizontal: boolean): boolean =>
  horizontal
    ? Math.min(una.y + una.alto, otra.y + otra.alto) - Math.max(una.y, otra.y) > ENFRENTE
    : Math.min(una.x + una.ancho, otra.x + otra.ancho) - Math.max(una.x, otra.x) > ENFRENTE;

/**
 * La pieza más cercana hacia ese lado. Hacia la derecha o hacia abajo se entra antes en las partes de una pieza
 * que en lo que hay fuera. Después gana la que está enfrente y dentro de tantas cajas como esta: así se recorre una
 * tabla por filas y por columnas sin salir a cada paso a la caja que la contiene. Si no hay ninguna, hacia la
 * izquierda o hacia arriba se sale a esa caja. De dos cajas iguales, la de fuera es la que va antes en la lista.
 */
export function vecinaHacia(piezas: readonly CajaDePieza[], desde: IdPieza, rumbo: Rumbo): IdPieza | null {
  const lugar = piezas.findIndex(({ id }) => id === desde);
  const partida = piezas[lugar];
  if (partida === undefined) return null;
  const horizontal = rumbo === 'izquierda' || rumbo === 'derecha';
  const signo = rumbo === 'derecha' || rumbo === 'abajo' ? 1 : -1;
  const salida = centro(partida);
  const partes: Candidata[] = [];
  const iguales: Candidata[] = [];
  const otras: Candidata[] = [];
  const guarda = (cual: number, suya: number): boolean => {
    const [caja, parte] = [piezas[cual], piezas[suya]];
    if (cual === suya || caja === undefined || parte === undefined) return false;
    return contiene(caja, parte) && !(contiene(parte, caja) && cual > suya);
  };
  const cajasDe = (suya: number): number => piezas.filter((_, cual) => guarda(cual, suya)).length;
  const deCuantas = cajasDe(lugar);
  // La caja más pequeña de las que la contienen, que es la que está dentro de más.
  const suCaja = [...piezas.keys()]
    .filter((cual) => guarda(cual, lugar))
    .reduce((mejor, cual) => (mejor === -1 || cajasDe(cual) >= cajasDe(mejor) ? cual : mejor), -1);
  for (const [otro, pieza] of piezas.entries()) {
    if (otro === lugar) continue;
    const { id } = pieza;
    const fuera = guarda(otro, lugar);
    const dentro = guarda(lugar, otro);
    if (dentro || fuera) {
      const coste = Math.abs(horizontal ? pieza.x - partida.x : pieza.y - partida.y);
      if (dentro && signo === 1) partes.push({ id, coste });
      if (otro === suCaja && signo === -1) otras.push({ id, coste });
      continue;
    }
    const llegada = centro(pieza);
    const [x, y] = [llegada.x - salida.x, llegada.y - salida.y];
    const avance = signo * (horizontal ? x : y);
    if (avance < 1) continue;
    const candidata = { id, coste: avance + DESVIO * Math.abs(horizontal ? y : x) };
    otras.push(candidata);
    if (seEnfrentan(partida, pieza, horizontal) && cajasDe(otro) === deCuantas) iguales.push(candidata);
  }
  return masBarata([partes, iguales, otras].find(({ length }) => length > 0) ?? []);
}

/**
 * La siguiente o la anterior en el orden del dibujo. Con las flechas puede quedar alguna sin alcanzar, según
 * cómo estén colocadas; así se llega a todas.
 */
export function vecinaEnOrden(piezas: readonly IdPieza[], desde: IdPieza, sentido: 1 | -1): IdPieza | null {
  const lugar = piezas.indexOf(desde);
  return lugar === -1 ? null : (piezas[lugar + sentido] ?? null);
}
