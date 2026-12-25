/** Todas las funciones ((a·k + b) mod 7) mod 3, una por cada `a` y cada `b`. Son las del capítulo con un primo pequeño. */
export const PRIMO = 7;
export const CASILLAS = 3;

export interface Funcion {
  readonly a: number;
  readonly b: number;
}

/** Dos claves distintas, de 0 a 6. */
export type Pareja = readonly [una: number, otra: number];

/** Los valores de `a`. El 0 no vale, porque llevaría todas las claves al mismo sitio. */
export const FACTORES: readonly number[] = Array.from({ length: PRIMO - 1 }, (_, lugar) => lugar + 1);
export const SUMANDOS: readonly number[] = Array.from({ length: PRIMO }, (_, lugar) => lugar);
export const FUNCIONES: readonly Funcion[] = FACTORES.flatMap((a) => SUMANDOS.map((b) => ({ a, b })));

export const esClave = (numero: number): boolean => Number.isInteger(numero) && numero >= 0 && numero < PRIMO;

/** El resto entre el primo, que es distinto para cada clave. */
export const primerResto = ({ a, b }: Funcion, clave: number): number => (a * clave + b) % PRIMO;

export const casillaDe = (funcion: Funcion, clave: number): number => primerResto(funcion, clave) % CASILLAS;

export const chocan = (funcion: Funcion, [una, otra]: Pareja): boolean =>
  casillaDe(funcion, una) === casillaDe(funcion, otra);

/** Con cuántas funciones chocan dos claves, entre las que tengan esos valores de `a`. */
export const cuantasChocan = (pareja: Pareja, factores: readonly number[] = FACTORES): number =>
  FUNCIONES.filter((funcion) => factores.includes(funcion.a) && chocan(funcion, pareja)).length;
