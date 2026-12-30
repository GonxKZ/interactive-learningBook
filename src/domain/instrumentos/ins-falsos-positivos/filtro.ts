/**
 * Un filtro de Bloom pequeño, para poder verlo entero. Las claves son números, y dan igual cuáles: lo único que se hace con
 * ellas es revolverlas.
 */
import { crearAzar, tirarReal } from '#dominio/azar/azar.ts';

export interface Medidas {
  /** Cuántos bits tiene. */
  readonly bits: number;
  /** Cuántos se ponen a uno con cada clave. */
  readonly sitios: number;
}

/** Cuántas claves que no están se preguntan. */
export const PREGUNTAS = 1000;

/** Las que se preguntan llevan otros números que las que se meten. */
const PRIMERA_PREGUNTA = 1_000_000;
export const preguntaDe = (cual: number): number => PRIMERA_PREGUNTA + cual;

/** Con otra, los números de las escenas cambian un poco y siguen contando lo mismo. */
const SEMILLA = 63_352;
/** Las que puede haber como mucho, para que dos claves no compartan ninguna. */
const FUNCIONES = 16;

/** Lo que da una de las funciones con una clave. Un generador al azar revuelve su semilla, que es lo que se le pide a un hash. */
const sitioDe = (clave: number, cual: number, bits: number): number =>
  Math.floor(tirarReal(crearAzar(clave * FUNCIONES + cual + SEMILLA)).valor * bits);

/** Los sitios de una clave, cada uno de su función. Pueden repetirse, como en un filtro de verdad. */
export const sitiosDe = (clave: number, { bits, sitios }: Medidas): readonly number[] =>
  Array.from({ length: sitios }, (_, cual) => sitioDe(clave, cual, bits));

/** Si a una clave se le contesta «quizá». Se miran sus sitios de uno en uno, y con el primer cero ya se sabe que no. */
export function diceQuiza(clave: number, { bits, sitios }: Medidas, unos: ReadonlySet<number>): boolean {
  for (let cual = 0; cual < sitios; cual += 1) if (!unos.has(sitioDe(clave, cual, bits))) return false;
  return true;
}

/** Los bits que están a uno después de meter las primeras `claves`. */
export const unosCon = (medidas: Medidas, claves: number): ReadonlySet<number> =>
  new Set(Array.from({ length: claves }, (_, clave) => sitiosDe(clave, medidas)).flat());

/** La parte de las que no están que recibe un «quizá», si el filtro es grande. Es la fórmula del capítulo. */
export const formula = ({ bits, sitios }: Medidas, claves: number): number =>
  (1 - Math.exp((-sitios * claves) / bits)) ** sitios;
