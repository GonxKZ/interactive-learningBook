/**
 * A qué servidor le toca cada foto, con las dos maneras de repartir que compara la mesa.
 *
 * El **círculo** sigue la idea de Karger y otros (1997), con la regla de Chord (2001) y como lo construye
 * libmemcached: las posiciones van de 0 a 2³² − 1 y dan la vuelta, el punto número k de Lugo está en los
 * cuatro primeros bytes del MD5 de «lugo-k», leídos del último al primero, la foto 17 en los del MD5 de
 * «foto-17», y cada foto le toca al primer punto que hay en su posición o después. El **resto** es el reparto de siempre: el mismo número de la foto, entre cuántos
 * servidores hay. Los dos se contrastan con libmemcached en `pruebas/lab11/anillo/`.
 */
import { md5 } from '../comun/md5.ts';
import { recordar } from '../comun/memoria.ts';

export const SERVIDORES = [
  'cadiz',
  'lugo',
  'soria',
  'teruel',
  'zamora',
  'burgos',
  'huelva',
  'avila',
] as const;
export type IdServidor = (typeof SERVIDORES)[number];

export const NOMBRES: Readonly<Record<IdServidor, string>> = {
  cadiz: 'Cádiz',
  lugo: 'Lugo',
  soria: 'Soria',
  teruel: 'Teruel',
  zamora: 'Zamora',
  burgos: 'Burgos',
  huelva: 'Huelva',
  avila: 'Ávila',
};

/** Posiciones que hay en el círculo. */
export const VUELTA = 2 ** 32;

/** Dónde cae un texto en el círculo. */
export const posicionDe: (texto: string) => number = recordar(
  (texto: string) => md5(texto)[0],
  (texto) => texto,
  20_000,
);

/** El texto cuyo MD5 dice dónde cae el punto número `numero` de un servidor. */
export const nombreDePunto = (servidor: string, numero: number): string => `${servidor}-${numero}`;

/** Un punto del círculo. El contraste con libmemcached usa nombres cualesquiera; la mesa, los de sus servidores. */
export interface Punto<Id extends string = IdServidor> {
  readonly posicion: number;
  readonly servidor: Id;
  /** Qué punto de ese servidor es, contando desde cero. */
  readonly numero: number;
}

/** Los puntos en orden, empezando por la posición 0. Dos en la misma posición van por el orden de sus servidores. */
export type Circulo<Id extends string = IdServidor> = readonly Punto<Id>[];

export interface PuntosDeServidor<Id extends string = IdServidor> {
  readonly id: Id;
  /** Cuántos puntos tiene puestos en el círculo. */
  readonly colocados: number;
}

export function circuloDe<Id extends string>(servidores: readonly PuntosDeServidor<Id>[]): Circulo<Id> {
  return servidores
    .flatMap(({ id, colocados }) =>
      Array.from({ length: colocados }, (_, numero): Punto<Id> => {
        return { posicion: posicionDe(nombreDePunto(id, numero)), servidor: id, numero };
      }),
    )
    .sort((uno, otro) => uno.posicion - otro.posicion);
}

/** El índice del primer punto que hay en esa posición o después, dando la vuelta. −1 en un círculo vacío. */
export function sucesor(circulo: Circulo<string>, posicion: number): number {
  let desde = 0;
  let hasta = circulo.length;
  while (desde < hasta) {
    const medio = (desde + hasta) >>> 1;
    if ((circulo[medio]?.posicion ?? VUELTA) < posicion) desde = medio + 1;
    else hasta = medio;
  }
  return desde === circulo.length ? (circulo.length === 0 ? -1 : 0) : desde;
}

/**
 * Cuántas posiciones le tocan a un punto: desde la siguiente al punto anterior hasta la suya. Con un solo
 * punto, todas.
 */
export function anchoDelTramo(circulo: Circulo<string>, indice: number): number {
  const punto = circulo[indice];
  const anterior = circulo.at(indice - 1);
  if (punto === undefined || anterior === undefined) return 0;
  if (circulo.length === 1) return VUELTA;
  return (punto.posicion - anterior.posicion + VUELTA) % VUELTA;
}

/**
 * Los puntos que se encuentra una foto al avanzar por el círculo, uno por copia. Con `saltarRepetidos` se
 * salta los de un servidor que ya tiene copia, como la lista de preferencia de Dynamo; sin eso, coge los
 * que vengan. Da menos de `copias` si no hay tantos servidores distintos, o tantos puntos.
 */
export function puntosPara<Id extends string>(
  circulo: Circulo<Id>,
  posicion: number,
  copias: number,
  saltarRepetidos: boolean,
): readonly Punto<Id>[] {
  const primero = sucesor(circulo, posicion);
  const elegidos: Punto<Id>[] = [];
  for (let paso = 0; paso < circulo.length && elegidos.length < copias; paso += 1) {
    const punto = circulo[(primero + paso) % circulo.length];
    if (punto === undefined) break;
    if (saltarRepetidos && elegidos.some(({ servidor }) => servidor === punto.servidor)) continue;
    elegidos.push(punto);
  }
  return elegidos;
}

/** Los servidores que le tocan a una foto con el resto de la división: el suyo y los siguientes de la lista. */
export function servidoresPorResto<Id extends string>(
  servidores: readonly Id[],
  posicion: number,
  copias: number,
): readonly Id[] {
  const primero = posicion % servidores.length;
  return Array.from(
    { length: Math.min(copias, servidores.length) },
    (_, paso) => servidores[(primero + paso) % servidores.length],
  ).filter((id) => id !== undefined);
}
