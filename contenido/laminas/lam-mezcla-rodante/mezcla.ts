/**
 * Una hoja de C₁ y lo que le toca de C₀, con las medidas del artículo: 250 entradas por página y unas diez nuevas para
 * cada una. Las cuentas están sorteadas, siempre con la misma semilla.
 */
export const POR_HOJA = 250;
export const HOJAS = 64;
/** Las diez que han llegado para esta hoja desde que pasó el cursor. */
const NUEVAS = 10;
/** Con 576 millones de entradas y cien millones de cuentas, una hoja lleva las de unas 43. */
export const PRIMERA = 41_283_017;
export const CUENTAS = 43;

/** Las hojas nuevas que se llenan con unas cuantas viejas. Son algunas más, porque llevan también lo de C₀. */
export const salenDe = (viejas: number): number => Math.floor((viejas * (POR_HOJA + NUEVAS)) / POR_HOJA);

/** Números entre 0 y 1, siempre los mismos. */
export function sorteo(semilla: number): () => number {
  let estado = semilla;
  return () => {
    estado = (estado + 0x6d2b79f5) | 0;
    let t = Math.imul(estado ^ (estado >>> 15), 1 | estado);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 2 ** 32;
  };
}
const cuentas = (cuantas: number, semilla: number): readonly number[] => {
  const dado = sorteo(semilla);
  return Array.from({ length: cuantas }, () => PRIMERA + Math.floor(dado() * CUENTAS)).toSorted(
    (a, b) => a - b,
  );
};

/** La hoja vieja, y el tramo de C₀ que cae entre sus claves. */
export const VIEJA = cuentas(POR_HOJA, 1996);
export const TRAMO = cuentas(NUEVAS, 4);

export interface Entrada {
  readonly cuenta: number;
  readonly nueva: boolean;
}
/** Las dos juntas y en orden. La hora va detrás de la cuenta, así que lo nuevo va detrás de lo viejo de su cuenta. */
export const MEZCLADAS: readonly Entrada[] = [
  ...VIEJA.map((cuenta) => ({ cuenta, nueva: false })),
  ...TRAMO.map((cuenta) => ({ cuenta, nueva: true })),
].toSorted((una, otra) => una.cuenta - otra.cuenta || Number(una.nueva) - Number(otra.nueva));

/**
 * Lo que espera en C₀ en cada trozo de las claves, de 0 a 1. El cursor se lo ha llevado todo por donde acaba de pasar, y
 * justo delante de él está la parte por la que hace más tiempo que no pasa.
 */
export const loQueEspera = (donde: number, cursor: number): number =>
  donde < cursor ? cursor - donde : 1 - donde + cursor;
