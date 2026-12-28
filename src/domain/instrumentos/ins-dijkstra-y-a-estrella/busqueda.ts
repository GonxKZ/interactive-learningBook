/** La búsqueda del capítulo: cerrar una y otra vez la esquina que menos suma. Sin pista es la de Dijkstra. */
import { callesDe, CIUDAD, ESQUINAS, LLEGADA, manzanas, SALIDA } from './ciudad.ts';
import type { Esquina } from './ciudad.ts';

export interface Busqueda {
  /** Los segundos por calle que promete la pista. Con cero no hay pista. */
  readonly porCalle: number;
  /** Las esquinas por las que no se puede pasar. */
  readonly cortadas: readonly Esquina[];
  /** Lo que se tarda en llegar a cada esquina por el mejor camino visto, o `null` si no se ha visto ninguno. */
  readonly lleva: readonly (number | null)[];
  /** La esquina de la que se viene por ese camino. */
  readonly desde: readonly (Esquina | null)[];
  /** En el orden en que se han cerrado. */
  readonly cerradas: readonly Esquina[];
}

/** Nada en ninguna esquina, y cero segundos en la salida. */
const NADA: readonly (number | null)[] = Array.from({ length: ESQUINAS }, () => null);
const EN_LA_SALIDA = NADA.with(SALIDA, 0);

export function empezar(porCalle: number, cortadas: readonly Esquina[]): Busqueda {
  return { porCalle, cortadas, lleva: EN_LA_SALIDA, desde: NADA, cerradas: [] };
}

/** Lo que falta desde una esquina, como poco, según la pista. */
export const faltaDesde = (esquina: Esquina, porCalle: number): number =>
  porCalle * manzanas(esquina, LLEGADA);

/** Una esquina a la que se sabe llegar y que no se ha cerrado. */
export interface EnCola {
  readonly esquina: Esquina;
  readonly lleva: number;
  readonly falta: number;
}

const suma = ({ lleva, falta }: EnCola): number => lleva + falta;

/** Las que esperan, en el orden en que saldrían. Si suman lo mismo, antes la que está más arriba o a la izquierda. */
export const colaDe = ({ porCalle, lleva, cerradas }: Busqueda): readonly EnCola[] =>
  lleva
    .flatMap((suyo, esquina): readonly EnCola[] =>
      suyo === null || cerradas.includes(esquina)
        ? []
        : [{ esquina, lleva: suyo, falta: faltaDesde(esquina, porCalle) }],
    )
    .toSorted((una, otra) => suma(una) - suma(otra) || una.esquina - otra.esquina);

export const haLlegado = ({ cerradas }: Busqueda): boolean => cerradas.includes(LLEGADA);

export interface Cierre {
  readonly busqueda: Busqueda;
  readonly sale: EnCola;
  /** Las vecinas a las que se llega antes por aquí que por donde se sabía. */
  readonly mejoran: readonly Esquina[];
}

/** Cierra la que menos suma y mira a sus vecinas. Con la llegada ya cerrada, o sin cola, no queda nada que hacer. */
export function cerrar(busqueda: Busqueda): Cierre | null {
  const [sale] = colaDe(busqueda);
  if (sale === undefined || haLlegado(busqueda)) return null;
  const { esquina } = sale;
  const cerradas = [...busqueda.cerradas, esquina];
  const [lleva, desde] = [[...busqueda.lleva], [...busqueda.desde]];
  const mejoran = (esquina === LLEGADA ? [] : callesDe(esquina, CIUDAD)).flatMap(({ hacia, segundos }) => {
    const [antes, ahora] = [lleva[hacia] ?? null, sale.lleva + segundos];
    const vale =
      !busqueda.cortadas.includes(hacia) && !cerradas.includes(hacia) && (antes === null || ahora < antes);
    if (!vale) return [];
    lleva[hacia] = ahora;
    desde[hacia] = esquina;
    return [hacia];
  });
  return { busqueda: { ...busqueda, lleva, desde, cerradas }, sale, mejoran };
}

/** El camino que se ha encontrado hasta una esquina, desde la salida. */
export function caminoHasta(esquina: Esquina, { desde }: Pick<Busqueda, 'desde'>): readonly Esquina[] {
  const previa = desde[esquina] ?? null;
  return previa === null ? [esquina] : [...caminoHasta(previa, { desde }), esquina];
}

/** Lo que se tarda hasta la llegada, cuando ya se ha cerrado. */
export const tarda = (busqueda: Busqueda): number | null =>
  haLlegado(busqueda) ? (busqueda.lleva[LLEGADA] ?? null) : null;

/** Lo que se tarda en llegar a cada esquina, si mejoran las que puedan mejorar desde alguna vecina. */
const repasar = (
  tiempos: readonly (number | null)[],
  cortadas: readonly Esquina[],
): readonly (number | null)[] =>
  tiempos.map((suyo, esquina) => {
    if (cortadas.includes(esquina)) return null;
    const porCadaCalle = callesDe(esquina, CIUDAD).map(
      ({ hacia, segundos }) => (tiempos[hacia] ?? Infinity) + segundos,
    );
    const mejor = Math.min(suyo ?? Infinity, ...porCadaCalle);
    return mejor === Infinity ? null : mejor;
  });

/**
 * Lo que se tarda de verdad en llegar a cada esquina. Repasa todas las calles hasta que ninguna mejora nada, que es
 * Bellman-Ford: es lento y no se parece a lo que se quiere comprobar con él.
 */
export function tiemposDeVerdad(
  cortadas: readonly Esquina[],
  tiempos: readonly (number | null)[] = EN_LA_SALIDA,
): readonly (number | null)[] {
  const despues = repasar(tiempos, cortadas);
  return despues.every((uno, esquina) => uno === tiempos[esquina])
    ? tiempos
    : tiemposDeVerdad(cortadas, despues);
}
