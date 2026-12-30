/**
 * Una hoja de C₁ y lo que le toca de C₀, con las medidas del artículo: 250 entradas por página y unas diez nuevas para
 * cada una. Las cuentas están sorteadas, siempre con la misma semilla.
 */
export const POR_HOJA = 250;
export const HOJAS = 64;
/** Las diez que han llegado para esta hoja desde que pasó el cursor. */
const NUEVAS = 10;
/** Con 576 millones de entradas y cien millones de cuentas, una hoja lleva las de unas 43. El cursor va por la mitad. */
export const PRIMERA = 50_283_017;
export const CUENTAS = 43;

/** Las hojas nuevas que se llenan con unas cuantas viejas. Son algunas más, porque llevan también lo de C₀. */
export const salenDe = (viejas: number): number => Math.floor((viejas * (POR_HOJA + NUEVAS)) / POR_HOJA);
/** Las que se han gastado del bloque de la mesa. Con 25 se llenan justo 26, y no queda ninguna fila suelta. */
export const GASTADAS = 25;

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
/** Dos listas juntas y en orden. La hora va detrás de la cuenta, así que lo nuevo va detrás de lo viejo de su cuenta. */
export const mezclar = (vieja: readonly number[], tramo: readonly number[]): readonly Entrada[] =>
  [
    ...vieja.map((cuenta) => ({ cuenta, nueva: false })),
    ...tramo.map((cuenta) => ({ cuenta, nueva: true })),
  ].toSorted((una, otra) => una.cuenta - otra.cuenta || Number(una.nueva) - Number(otra.nueva));
export const MEZCLADAS = mezclar(VIEJA, TRAMO);
/** Las filas que lleva la hoja nueva cuando de la vieja se han gastado esas: ellas, y las nuevas que van delante. */
export const juntasCon = (viejas: number): number =>
  MEZCLADAS.flatMap(({ nueva }, i) => (nueva ? [] : [i]))[viejas] ?? MEZCLADAS.length;

/** Las tres últimas cifras, que es lo que cabe en una ficha. */
export const enTresCifras = (cuenta: number): string => String(cuenta % 1000).padStart(3, '0');

/** La fila que se borra en el caso de borrar: la primera de la cuenta acabada en 035. En C₀ no hay ninguna suya. */
export const CUAL_SE_BORRA = VIEJA.findIndex((cuenta) => enTresCifras(cuenta) === '035');
/** Con la marca de borrado en el sitio de la sexta: las otras nueve son las mismas. */
export const SIN_LA_SEXTA = TRAMO.filter((_, i) => i !== 5);
export const SIN_LA_BORRADA = mezclar(
  VIEJA.filter((_, i) => i !== CUAL_SE_BORRA),
  SIN_LA_SEXTA,
);
/** Las que le tocan a una hoja cuando en C₀ cabe la quinta parte. */
export const SOLO_DOS = TRAMO.filter((_, i) => i === 2 || i === 7);

/* — Lo que espera en C₀ ————————————————————————————————————————————————————————————————— */

export const BLOQUES = 24;
export const TROZOS = 92;

/**
 * Lo que espera en C₀ en cada trozo de las claves, de 0 a 1. El cursor se lo ha llevado todo por donde acaba de pasar, y
 * justo delante de él está la parte por la que hace más tiempo que no pasa.
 */
export const loQueEspera = (donde: number, cursor: number): number =>
  donde < cursor ? cursor - donde : 1 - donde + cursor;

/** Como quedó C₀ cuando el cursor había dejado atrás esos bloques, con lo que ha llegado desde entonces. */
export interface EnC0 {
  readonly va: number;
  /** Los bloques que se habrían mezclado mientras tanto, si el cursor no estuviera parado. */
  readonly despues?: number;
  /** En cuántas veces menos sitio tiene que caber. */
  readonly entre?: number;
}

/** Lo que se aparta cada trozo de la cuenta redonda, en bolitas. */
const AZAR: readonly number[] = (() => {
  const dado = sorteo(25);
  return Array.from({ length: TROZOS }, () => (dado() - 0.5) * 2.2);
})();

/** Las bolitas que hay en cada trozo. Justo delante del cursor, las diez del tramo. */
export const bolitas = ({ va, despues = 0, entre = 1 }: EnC0): readonly number[] => {
  const cursor = va / BLOQUES;
  return AZAR.map((azar, i) => {
    if (i === Math.round(TROZOS * cursor) && despues === 0) return NUEVAS / entre;
    const espera = loQueEspera((i + 0.5) / TROZOS, cursor) + despues / BLOQUES;
    return Math.min(11, Math.max(0, Math.round((espera * NUEVAS + azar) / entre)));
  });
};
export const total = (cuantas: readonly number[]): number => cuantas.reduce((suma, una) => suma + una, 0);

/** El último punto de control se hizo hace dos bloques. */
export const DEL_PUNTO = 10;
/** Las filas que han llegado desde entonces: están en el registro detrás de la marca, y en la copia de C₀ no. */
export const DESDE_EL_PUNTO =
  total(bolitas({ va: DEL_PUNTO, despues: BLOQUES / 2 - DEL_PUNTO })) - total(bolitas({ va: DEL_PUNTO }));
