/** Quiénes pasan en cada escena y lo que dejan en los registros. Todo sale de los pasos que se hayan dado. */
import { estimar, juntar, pasan, vacios } from './registros.ts';
import type { Registros } from './registros.ts';

export interface Configuracion {
  /** Ver pasar a unos cuantos y después a miles, contar veinte grupos iguales de grandes o juntar lo de dos días. */
  readonly modo: 'pasan' | 'grupos' | 'dias';
  /** Con cuántos bits del hash se elige el registro. */
  readonly bits: number;
}

export interface Estado extends Configuracion {
  readonly hechos: number;
}

export const seguidos = (cuantos: number, desde = 0): readonly number[] =>
  Array.from({ length: cuantos }, (_, i) => desde + i);

/** Los primeros, uno a uno. El cuarto es el segundo, que vuelve, y al último no le hace caso su registro. */
export const PRIMEROS: readonly number[] = [0, 1, 2, 1, 5, 3];
/** Y después, cuántos distintos han pasado al acabar cada paso. */
export const HASTA: readonly number[] = [30, 100, 300, 1000, 3000, 10_000];

export const GRUPOS = 20;
export const DEL_GRUPO = 10_000;
/** Lo que va de los números de un grupo a los del siguiente, para que no haya nadie en dos. */
const ENTRE_GRUPOS = 1_000_003;

export const DE_UN_DIA = 1000;
/** Los del martes que ya habían venido el lunes. */
export const REPITEN = 200;
/** Los registros que se juntan en cada paso. */
export const A_LA_VEZ = 4;

export const pasosDe = ({ modo, bits }: Configuracion): number =>
  ({
    pasan: PRIMEROS.length + HASTA.length,
    grupos: GRUPOS,
    // El último es para comparar con el que los hubiera visto a todos.
    dias: 2 ** bits / A_LA_VEZ + 1,
  })[modo];

export const seAcabo = (estado: Estado): boolean => estado.hechos >= pasosDe(estado);

const vistos = new Map<string, Registros>();
/** Los registros después de ver a unos cuantos seguidos. Contar diez mil cuesta, y se pregunta muchas veces por los mismos. */
function deSeguidos(bits: number, cuantos: number, desde = 0): Registros {
  const cuales = [bits, cuantos, desde].join();
  const registros = vistos.get(cuales) ?? pasan(vacios(bits), seguidos(cuantos, desde));
  vistos.set(cuales, registros);
  return registros;
}

const delGrupo = (bits: number, cual: number): Registros =>
  deSeguidos(bits, DEL_GRUPO, (cual - 1) * ENTRE_GRUPOS);

export interface LosDosDias {
  readonly lunes: Registros;
  readonly martes: Registros;
  /** El que habría visto a todos los de los dos días. */
  readonly todos: Registros;
}
export const losDosDias = ({ bits }: Configuracion): LosDosDias => ({
  lunes: deSeguidos(bits, DE_UN_DIA),
  martes: deSeguidos(bits, DE_UN_DIA, DE_UN_DIA - REPITEN),
  todos: deSeguidos(bits, 2 * DE_UN_DIA - REPITEN),
});

/** En los dos días, los registros que ya se han juntado. */
export const juntados = ({ bits, hechos }: Estado): number => Math.min(2 ** bits, hechos * A_LA_VEZ);

/** Lo apuntado: lo que va llegando, lo del último grupo o lo que ya se ha juntado de los dos días. */
export function registrosDe(estado: Estado): Registros {
  const { modo, bits, hechos } = estado;
  if (hechos === 0) return vacios(bits);
  if (modo === 'grupos') return delGrupo(bits, hechos);
  if (modo === 'pasan')
    return hechos <= PRIMEROS.length
      ? pasan(vacios(bits), PRIMEROS.slice(0, hechos))
      : deSeguidos(bits, HASTA[hechos - PRIMEROS.length - 1] ?? 0);
  const { lunes, martes } = losDosDias(estado);
  return juntar(lunes, martes).map((mayor, cual) => (cual < juntados(estado) ? mayor : 0));
}

/** Cuántos distintos han pasado de verdad. */
export function distintosDe({ modo, hechos }: Estado): number {
  if (modo === 'dias') return 2 * DE_UN_DIA - REPITEN;
  if (hechos === 0) return 0;
  if (modo === 'grupos') return DEL_GRUPO;
  return HASTA[hechos - PRIMEROS.length - 1] ?? new Set(PRIMEROS.slice(0, hechos)).size;
}

/** El que acaba de pasar, mientras pasan de uno en uno. */
export const elUltimo = ({ modo, hechos }: Estado): number | null =>
  modo === 'pasan' && hechos <= PRIMEROS.length ? (PRIMEROS[hechos - 1] ?? null) : null;

/** Lo que se ha equivocado con cada grupo de los que ya han pasado, en tanto por uno. */
export const erroresDe = ({ modo, bits, hechos }: Estado): readonly number[] =>
  modo === 'grupos' ? seguidos(hechos, 1).map((cual) => estimar(delGrupo(bits, cual)) / DEL_GRUPO - 1) : [];

/** El error típico de los grupos que ya han pasado: la raíz de la media de sus cuadrados. */
export function tipicoDe(estado: Estado): number {
  const errores = erroresDe(estado);
  return Math.sqrt(errores.reduce((suma, error) => suma + error ** 2, 0) / Math.max(1, errores.length));
}
