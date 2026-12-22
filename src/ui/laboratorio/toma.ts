/** Las cuentas de una toma: el trozo de película que va de un paso al siguiente. */

export interface Punto {
  readonly x: number;
  readonly y: number;
}

export interface Caja extends Punto {
  readonly ancho: number;
  readonly alto: number;
}

/** Lo que no llega a medio píxel no es un movimiento. */
const QUIETO = 0.5;
/** Lo que se aparta de la recta el camino de un dato, respecto a lo que recorre, y como mucho. */
const ARCO = 0.18;
const ARCO_MAXIMO = 56;

/**
 * Cuánto hay que apartar cada pieza de su sitio nuevo para verla en el de antes. Una parte viaja con quien la
 * contiene, así que solo se cuenta lo que se mueve por su cuenta.
 */
export function saltosDe(
  antes: ReadonlyMap<string, Caja>,
  despues: ReadonlyMap<string, Caja>,
  padreDe: (id: string) => string | null,
): ReadonlyMap<string, Punto> {
  const enteros = new Map<string, Punto>();
  for (const [id, caja] of despues) {
    const anterior = antes.get(id);
    if (anterior !== undefined) enteros.set(id, { x: anterior.x - caja.x, y: anterior.y - caja.y });
  }
  const deQuienLaContiene = (id: string): Punto => {
    const padre = padreDe(id);
    if (padre === null) return { x: 0, y: 0 };
    return enteros.get(padre) ?? deQuienLaContiene(padre);
  };
  const propios = new Map<string, Punto>();
  for (const [id, salto] of enteros) {
    const ajeno = deQuienLaContiene(id);
    const propio = { x: salto.x - ajeno.x, y: salto.y - ajeno.y };
    if (Math.hypot(propio.x, propio.y) >= QUIETO) propios.set(id, propio);
  }
  return propios;
}

/** Un punto del arco que va de `desde` a `hacia`; `parte` va de 0 a 1. */
export function enElCamino(desde: Punto, hacia: Punto, parte: number): Punto {
  if (parte <= 0) return desde;
  if (parte >= 1) return hacia;
  const [x, y] = [hacia.x - desde.x, hacia.y - desde.y];
  const largo = Math.hypot(x, y);
  if (largo === 0) return desde;
  const alto = Math.min(ARCO_MAXIMO, ARCO * largo) * 4 * parte * (1 - parte);
  // Perpendicular a la recta y hacia arriba: la ida y la vuelta se ven por el mismo sitio.
  const lado = x >= 0 ? 1 : -1;
  return {
    x: desde.x + x * parte + ((lado * y) / largo) * alto,
    y: desde.y + y * parte - ((lado * x) / largo) * alto,
  };
}

/** Qué parte de su tramo lleva recorrida un dato cuando la toma va por `t`. */
export function parteDelTramo([inicio, fin]: readonly [number, number], t: number): number {
  if (t >= fin) return 1;
  return t <= inicio ? 0 : (t - inicio) / (fin - inicio);
}
