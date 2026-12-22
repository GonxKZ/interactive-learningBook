/**
 * El mapa de la biblioteca: cada obra es una hoja y cada año, una fila. La fila más alta es la del último
 * año y la más baja la del primero, así que se baja hacia lo antiguo.
 *
 * Dentro de su fila, las hojas se reparten a los dos lados del centro. Las de la capa más honda, el
 * silicio, van en medio, y las demás capas las envuelven en orden. Como cada fila está centrada, la
 * biblioteca entera dibuja un tronco que se ensancha: poco papel hasta 1970, mucho desde 1990.
 *
 * Todo se mide en hojas y en filas. Quien dibuja decide cuántos píxeles mide cada una.
 */
import type { Intervalo } from '#dominio/hipergrafo/hipergrafo.ts';

export interface Punto {
  readonly x: number;
  readonly y: number;
}

export interface Disposicion {
  readonly anios: Intervalo;
  /** Las obras de cada año, de izquierda a derecha, por su posición en el catálogo. La fila 0 es el último año. */
  readonly filas: readonly (readonly number[])[];
  /** Cuántas hojas tiene la fila más ancha. El mapa va de `-ancho / 2` a `ancho / 2`. */
  readonly ancho: number;
  /** La esquina de arriba a la izquierda de cada hoja, que mide 1 × 1. El 0 de `x` es el centro del mapa. */
  readonly hojas: readonly Punto[];
}

/** Las obras de una fila, dadas de la más honda a la más superficial, puestas a los dos lados del centro. */
function alrededorDelCentro(obras: readonly number[]): readonly number[] {
  const derecha = obras.filter((_, k) => k % 2 === 0);
  const izquierda = obras.filter((_, k) => k % 2 === 1);
  return [...izquierda.reverse(), ...derecha];
}

/**
 * `aniosDeCadaObra[p]` y `capaDeCadaObra[p]` son los de la obra `p`. Una capa menor queda más cerca del
 * centro. Todos los años tienen que caer dentro de `anios`.
 */
export function disponer(
  aniosDeCadaObra: readonly number[],
  capaDeCadaObra: readonly number[],
  anios: Intervalo,
): Disposicion {
  const capa = (p: number): number => capaDeCadaObra[p] ?? 0;
  const filas = Array.from({ length: anios.hasta - anios.desde + 1 }, (): number[] => []);
  aniosDeCadaObra.forEach((anio, p) => {
    const suya = filas[anios.hasta - anio];
    if (suya === undefined) {
      throw new RangeError(`La obra ${p} es de ${anio} y el mapa va de ${anios.desde} a ${anios.hasta}`);
    }
    suya.push(p);
  });
  const puestas = filas.map((obras) => alrededorDelCentro(obras.sort((a, b) => capa(a) - capa(b) || a - b)));

  const hojas = aniosDeCadaObra.map((): Punto => ({ x: 0, y: 0 }));
  puestas.forEach((obras, y) => {
    obras.forEach((p, k) => {
      hojas[p] = { x: k - obras.length / 2, y };
    });
  });
  return { anios, filas: puestas, ancho: Math.max(0, ...puestas.map((obras) => obras.length)), hojas };
}

export const filaDelAnio = (mapa: Disposicion, anio: number): number => mapa.anios.hasta - anio;

/** El centro de una hoja. */
export function centroDe(mapa: Disposicion, obra: number): Punto | null {
  const hoja = mapa.hojas[obra];
  return hoja === undefined ? null : { x: hoja.x + 0.5, y: hoja.y + 0.5 };
}

/**
 * La obra que hay en un punto. Fuera de la fila, la del borde si no queda a más de `margen` hojas: con el
 * dedo o en una pantalla estrecha nadie acierta en una hoja de dos píxeles.
 */
export function obraEn(mapa: Disposicion, { x, y }: Punto, margen = 0): number | null {
  const obras = mapa.filas[Math.floor(y)];
  if (obras === undefined || obras.length === 0) return null;
  const lugar = x + obras.length / 2;
  if (lugar < -margen || lugar >= obras.length + margen) return null;
  return obras[Math.max(0, Math.min(obras.length - 1, Math.floor(lugar)))] ?? null;
}

/**
 * La obra más cercana a un punto, para el dedo: la de su fila o, si cae lejos, la de la fila con hojas más
 * próxima, sin alejarse más de `hojas` a los lados ni de `filas` arriba o abajo.
 */
export function obraCercana(mapa: Disposicion, { x, y }: Punto, hojas: number, filas: number): number | null {
  for (let lejos = 0; lejos <= filas; lejos += 1) {
    const obra = obraEn(mapa, { x, y: y - lejos }, hojas) ?? obraEn(mapa, { x, y: y + lejos }, hojas);
    if (obra !== null) return obra;
  }
  return null;
}

/** Qué lugar ocupa una obra entre las de su año, contando desde 1 y de izquierda a derecha, y cuántas son. */
export function lugarEnSuAnio(
  mapa: Disposicion,
  obra: number,
): { readonly lugar: number; readonly de: number } {
  const suya = mapa.filas[mapa.hojas[obra]?.y ?? -1] ?? [];
  return { lugar: suya.indexOf(obra) + 1, de: suya.length };
}

export type Rumbo = 'izquierda' | 'derecha' | 'antes' | 'despues';

/**
 * La obra a la que se llega con las flechas. A los lados, la siguiente del mismo año. Arriba y abajo, la
 * que cae más en vertical en el siguiente año que tenga alguna. En los bordes no hay ninguna.
 */
export function vecina(mapa: Disposicion, obra: number, rumbo: Rumbo): number | null {
  const hoja = mapa.hojas[obra];
  if (hoja === undefined) return null;
  const suya = mapa.filas[hoja.y] ?? [];
  if (rumbo === 'izquierda' || rumbo === 'derecha') {
    return suya[suya.indexOf(obra) + (rumbo === 'derecha' ? 1 : -1)] ?? null;
  }
  const paso = rumbo === 'antes' ? 1 : -1;
  for (let y = hoja.y + paso; y >= 0 && y < mapa.filas.length; y += paso) {
    const encontrada = obraEn(mapa, { x: hoja.x + 0.5, y }, Number.POSITIVE_INFINITY);
    if (encontrada !== null) return encontrada;
  }
  return null;
}

const corto = (valor: number): string => String(Number(valor.toFixed(2)));

/** Las hojas de esas obras, como el atributo `d` de un solo `<path>` de SVG. */
export function trazarHojas(mapa: Disposicion, obras: Iterable<number>): string {
  let trazo = '';
  for (const p of obras) {
    const hoja = mapa.hojas[p];
    if (hoja !== undefined) trazo += `M${corto(hoja.x)} ${corto(hoja.y)}h1v1h-1z`;
  }
  return trazo;
}
