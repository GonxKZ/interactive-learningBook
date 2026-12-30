/** Qué tipo gana al mezclar dos en una cuenta, y qué le pasa a cada número al cambiar de tipo. */
import { binary32, binary64, redondear, valorDeOrden } from '../../numeros/formato.ts';
import type { Formato } from '../../numeros/formato.ts';
import {
  comparar,
  escribir,
  multiplicar,
  negar,
  parteEntera,
  racional,
  restar,
  sumar,
} from '../../numeros/racional.ts';
import type { Racional } from '../../numeros/racional.ts';
import { numeroEscrito } from '../../texto/numeros.ts';

/** De menos rango a más. Al lado de cada entero con signo está el que mide lo mismo y no lo tiene. */
export const TIPOS = [
  'char',
  'int',
  'unsigned',
  'long',
  'unsigned long',
  'long long',
  'unsigned long long',
  'float',
  'double',
] as const;
export type Tipo = (typeof TIPOS)[number];
type Real = 'float' | 'double';
export type Entero = Exclude<Tipo, Real>;

/** Linux y macOS por un lado, y Windows por el otro, los tres de 64 bits. Solo cambia lo que mide un `long`. */
export type Plataforma = 'linux' | 'windows';

interface Hechura {
  readonly rango: 0 | 1 | 2 | 3;
  readonly conSigno: boolean;
}
const ENTEROS: Readonly<Record<Entero, Hechura>> = {
  char: { rango: 0, conSigno: true },
  int: { rango: 1, conSigno: true },
  unsigned: { rango: 1, conSigno: false },
  long: { rango: 2, conSigno: true },
  'unsigned long': { rango: 2, conSigno: false },
  'long long': { rango: 3, conSigno: true },
  'unsigned long long': { rango: 3, conSigno: false },
};
const FORMATOS: Readonly<Record<Real, Formato>> = { float: binary32, double: binary64 };

export const esReal = (tipo: Tipo): tipo is Real => tipo === 'float' || tipo === 'double';
export const llevaSigno = (tipo: Tipo): boolean => esReal(tipo) || ENTEROS[tipo].conSigno;

export function bitsDe(tipo: Tipo, plataforma: Plataforma): number {
  if (tipo === 'float') return 32;
  if (tipo === 'double') return 64;
  return [8, 32, plataforma === 'linux' ? 64 : 32, 64][ENTEROS[tipo].rango] ?? 64;
}

/** Los bits que tiene para las cifras: hasta ahí guarda todos los enteros, y de ahí en adelante se salta algunos. */
export const cifrasDe = (tipo: Real): number => FORMATOS[tipo].fraccion + 1;

export interface Limites {
  readonly menor: bigint;
  readonly mayor: bigint;
}
export function limitesDe(tipo: Entero, plataforma: Plataforma): Limites {
  const bits = BigInt(bitsDe(tipo, plataforma));
  return ENTEROS[tipo].conSigno
    ? { menor: -(2n ** (bits - 1n)), mayor: 2n ** (bits - 1n) - 1n }
    : { menor: 0n, mayor: 2n ** bits - 1n };
}
const cabe = (numero: bigint, { menor, mayor }: Limites): boolean => numero >= menor && numero <= mayor;

/* Qué tipo sale ------------------------------------------------------------------------------------ */

/** Los enteros pequeños pasan a `int` antes de cualquier cuenta. */
export const promocionar = (tipo: Tipo): Tipo => (tipo === 'char' ? 'int' : tipo);

/** Por qué gana el que gana. */
export type Regla = 'real' | 'iguales' | 'rango' | 'sin-signo' | 'caben' | 'ninguno-sirve';
export interface Mezcla {
  readonly comun: Tipo;
  readonly regla: Regla;
}

const SIN_SIGNO: Readonly<Record<Entero, Entero>> = {
  char: 'unsigned',
  int: 'unsigned',
  unsigned: 'unsigned',
  long: 'unsigned long',
  'unsigned long': 'unsigned long',
  'long long': 'unsigned long long',
  'unsigned long long': 'unsigned long long',
};

/** Los dos tipos de una cuenta, ya promocionados, y aquel en el que se hace. */
export function mezclar(a: Tipo, b: Tipo, plataforma: Plataforma): Mezcla {
  if (a === b) return { comun: a, regla: 'iguales' };
  if (esReal(a) || esReal(b)) {
    return { comun: a === 'double' || b === 'double' ? 'double' : 'float', regla: 'real' };
  }
  const [deA, deB] = [ENTEROS[a], ENTEROS[b]];
  if (deA.conSigno === deB.conSigno) return { comun: deA.rango > deB.rango ? a : b, regla: 'rango' };
  const [con, sin] = deA.conSigno ? [a, b] : [b, a];
  if (ENTEROS[sin].rango >= ENTEROS[con].rango) return { comun: sin, regla: 'sin-signo' };
  return bitsDe(con, plataforma) > bitsDe(sin, plataforma)
    ? { comun: con, regla: 'caben' }
    : { comun: SIN_SIGNO[con], regla: 'ninguno-sirve' };
}

/* Qué número queda ---------------------------------------------------------------------------------- */

/** El más cercano que se puede escribir en ese formato, o `null` si se sale por arriba. */
function alFormato(valor: Racional, tipo: Real): Racional | null {
  const { negativo, orden } = redondear(FORMATOS[tipo], valor, 'al-par');
  const magnitud = valorDeOrden(FORMATOS[tipo], orden);
  if (magnitud === null) return null;
  return negativo ? negar(magnitud) : magnitud;
}

/** El entero que tiene esos mismos bits de menos peso. */
function enSusBits(numero: bigint, tipo: Entero, plataforma: Plataforma): bigint {
  const bits = bitsDe(tipo, plataforma);
  return ENTEROS[tipo].conSigno ? BigInt.asIntN(bits, numero) : BigInt.asUintN(bits, numero);
}

/**
 * Lo que queda al escribir ese número en una variable de ese tipo. `null` si C++ no dice qué queda: un número con decimales
 * que se sale de un entero, o uno que se sale de un `float`.
 */
export function declarar(tipo: Tipo, escrito: Racional, plataforma: Plataforma): Racional | null {
  if (esReal(tipo)) return alFormato(escrito, tipo);
  if (escrito.d === 1n) {
    // El entero más largo que se puede escribir en un programa es de 64 bits.
    const seEscribe =
      cabe(escrito.n, limitesDe('long long', plataforma)) ||
      cabe(escrito.n, limitesDe('unsigned long long', plataforma));
    return seEscribe ? racional(enSusBits(escrito.n, tipo, plataforma)) : null;
  }
  const entera = escrito.n < 0n ? -parteEntera(negar(escrito)) : parteEntera(escrito);
  return cabe(entera, limitesDe(tipo, plataforma)) ? racional(entera) : null;
}

/** El número en el tipo común. Se sube siempre a uno que no es menor, y así no hay nada sin definir. */
export function convertir(valor: Racional, a: Tipo, plataforma: Plataforma): Racional {
  return declarar(a, valor, plataforma) ?? valor;
}

export const caben = (valor: Racional, tipo: Tipo, plataforma: Plataforma): boolean =>
  esReal(tipo) || (valor.d === 1n && cabe(valor.n, limitesDe(tipo, plataforma)));

/* La cuenta ------------------------------------------------------------------------------------------ */

export const OPERACIONES = ['<', '==', '+', '-', '*'] as const;
export type Operacion = (typeof OPERACIONES)[number];

/** Con los números de verdad, los que no tienen bits. */
export function enElPapel(operacion: Operacion, a: Racional, b: Racional): Racional | boolean {
  switch (operacion) {
    case '<':
      return comparar(a, b) < 0;
    case '==':
      return comparar(a, b) === 0;
    case '+':
      return sumar(a, b);
    case '-':
      return restar(a, b);
    case '*':
      return multiplicar(a, b);
  }
}

export type Resultado =
  | { readonly clase: 'cierto'; readonly valor: boolean }
  | { readonly clase: 'numero'; readonly tipo: Tipo; readonly valor: Racional }
  /** Un entero con signo que no cabe: C++ no dice qué sale. */
  | { readonly clase: 'sin-definir'; readonly tipo: Tipo }
  | { readonly clase: 'infinito'; readonly tipo: Tipo; readonly negativo: boolean };

/** La misma cuenta con los dos números en el tipo común, y lo que cabe en él. */
export function operar(
  operacion: Operacion,
  a: Racional,
  b: Racional,
  tipo: Tipo,
  plataforma: Plataforma,
): Resultado {
  const exacto = enElPapel(operacion, a, b);
  if (typeof exacto === 'boolean') return { clase: 'cierto', valor: exacto };
  if (esReal(tipo)) {
    const valor = alFormato(exacto, tipo);
    return valor === null
      ? { clase: 'infinito', tipo, negativo: exacto.n < 0n }
      : { clase: 'numero', tipo, valor };
  }
  if (caben(exacto, tipo, plataforma)) return { clase: 'numero', tipo, valor: exacto };
  return llevaSigno(tipo)
    ? { clase: 'sin-definir', tipo }
    : { clase: 'numero', tipo, valor: racional(enSusBits(exacto.n, tipo, plataforma)) };
}

/** «−1», «4 294 967 295», «0,5», «3,4 · 10³⁸». */
export const comoNumero = (valor: Racional): string =>
  valor.d === 1n && valor.n > -(2n ** 64n) && valor.n < 2n ** 64n
    ? numeroEscrito(valor.n)
    : escribir(valor, 17);
