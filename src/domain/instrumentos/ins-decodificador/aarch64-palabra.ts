import { campo, trozo } from './bits.ts';
import type { Campo } from './tipos.ts';

export interface Escrita {
  readonly texto: string;
  readonly hace: string;
  readonly campos: readonly Campo[];
}

/** Lo que cada familia necesita para leer una palabra de 32 bits. */
export interface Palabra {
  /** Los bits de `alto` a `bajo`, como número. */
  readonly p: (alto: number, bajo: number) => number;
  /** Un campo hecho con esos bits. */
  readonly c: (id: string, nombre: string, alto: number, bajo: number, significa: string) => Campo;
  readonly bytes: readonly number[];
  readonly entera: number;
  readonly direccion: bigint;
}

export const palabraCon = (bytes: readonly number[], entera: number, direccion: bigint): Palabra => ({
  p: (alto, bajo) => trozo(entera, alto, bajo),
  c: (id, nombre, alto, bajo, significa) => campo(bytes, id, nombre, [[alto, bajo]], significa),
  bytes,
  entera,
  direccion,
});

export const CONDICIONES = 'eq ne hs lo mi pl vs vc hi ls ge lt gt le al nv'.split(' ');
export const SE_CUMPLE = [
  'la última comparación dio igual (Z = 1)',
  'la última comparación dio distinto (Z = 0)',
  'el primero era mayor o igual, sin signo (C = 1)',
  'el primero era menor, sin signo (C = 0)',
  'el resultado fue negativo (N = 1)',
  'el resultado no fue negativo (N = 0)',
  'hubo desbordamiento (V = 1)',
  'no hubo desbordamiento (V = 0)',
  'el primero era mayor, sin signo (C = 1 y Z = 0)',
  'el primero era menor o igual, sin signo (C = 0 o Z = 1)',
  'el primero era mayor o igual (N = V)',
  'el primero era menor (N ≠ V)',
  'el primero era mayor (Z = 0 y N = V)',
  'el primero era menor o igual (Z = 1 o N ≠ V)',
  'se quiere, porque esta condición se cumple siempre',
  'se quiere, porque esta condición se cumple siempre',
];

/** El 31 es el registro cero o el puntero de pila, según la instrucción. */
export const conCero = (numero: number, doble: boolean): string =>
  `${doble ? 'x' : 'w'}${numero === 31 ? 'zr' : numero}`;
export function conPila(numero: number, doble: boolean): string {
  if (numero !== 31) return conCero(numero, doble);
  return doble ? 'sp' : 'wsp';
}

export const elNumero = (numero: number, nombre: string): string => `El ${numero} es ${nombre}.`;

export const campoSf = ({ c, p }: Palabra): Campo =>
  c(
    'sf',
    'Tamaño',
    31,
    31,
    p(31, 31) === 1
      ? 'Un 1: trabaja con los 64 bits, los registros x.'
      : 'Un 0: trabaja con 32 bits, los registros w.',
  );
export const campoS = ({ c, p }: Palabra): Campo =>
  c(
    's',
    '¿Cambia las banderas?',
    29,
    29,
    p(29, 29) === 1 ? 'Un 1: anota en N, Z, C y V cómo ha salido.' : 'Un 0: deja las banderas como estaban.',
  );
export const campoRd = ({ c, p }: Palabra, nombre: string, titulo = 'Registro de destino'): Campo =>
  c('rd', titulo, 4, 0, elNumero(p(4, 0), nombre));
export const campoRn = ({ c, p }: Palabra, nombre: string, titulo = 'Primer registro que lee'): Campo =>
  c('rn', titulo, 9, 5, elNumero(p(9, 5), nombre));
export const campoRm = ({ c, p }: Palabra, nombre: string, titulo = 'Segundo registro que lee'): Campo =>
  c('rm', titulo, 20, 16, elNumero(p(20, 16), nombre));
export const codigo = (
  { c }: Palabra,
  id: string,
  alto: number,
  bajo: number,
  significa = 'La familia de la instrucción.',
): Campo => c(id, 'Código de operación', alto, bajo, significa);

export const compara = (resta: boolean, a: string, b: string): string =>
  resta
    ? `Compara ${a} con ${b}: los resta, tira el resultado y anota en las banderas cómo ha salido`
    : `Suma ${a} y ${b}, tira el resultado y anota en las banderas cómo ha salido`;
export const anotando = (banderas: boolean, texto: string): string =>
  banderas ? `${texto}, y anota en las banderas cómo ha salido` : texto;
