/**
 * Formatos binarios de coma flotante de cualquier tamaño, con las reglas de IEEE 754.
 *
 * Cada valor sin signo se nombra por su **orden**, que son sus bits leídos como un entero: el cero es el 0, el
 * siguiente es el 1, y así hasta el infinito. Al pasar de un orden al siguiente se pasa de un número al que
 * viene detrás, también cuando cambia la ventana. Todo lo demás sale de ahí.
 */
import {
  CERO,
  absoluto,
  comparar,
  multiplicar,
  parteEntera,
  potenciaDeDos,
  racional,
  restar,
} from './racional.ts';
import type { Racional } from './racional.ts';

export interface Formato {
  /** Bits del exponente. */
  readonly exponente: number;
  /** Bits de la fracción, sin contar el que se da por sabido. */
  readonly fraccion: number;
  /** Sin ellos, entre el cero y el menor número normal no hay nada. */
  readonly subnormales: boolean;
}

export const binary16: Formato = { exponente: 5, fraccion: 10, subnormales: true };
export const binary32: Formato = { exponente: 8, fraccion: 23, subnormales: true };
export const binary64: Formato = { exponente: 11, fraccion: 52, subnormales: true };

export const MODOS = ['al-par', 'hacia-cero', 'hacia-arriba', 'hacia-abajo'] as const;
/** Al más cercano con los empates al par, y los tres modos dirigidos. */
export type Modo = (typeof MODOS)[number];

const entre = (valor: number, menor: number, mayor: number): boolean =>
  Number.isInteger(valor) && valor >= menor && valor <= mayor;

/** Con un solo bit de exponente no queda ninguno para los números normales. */
export const esValido = ({ exponente, fraccion }: Formato): boolean =>
  entre(exponente, 2, 11) && entre(fraccion, 1, 52);

export const sesgoDe = ({ exponente }: Formato): number => 2 ** (exponente - 1) - 1;
export const exponenteMayor = sesgoDe;
export const exponenteMenor = (formato: Formato): number => 1 - sesgoDe(formato);

/** Cuántos números hay en una ventana. */
const enUnaVentana = ({ fraccion }: Formato): bigint => 1n << BigInt(fraccion);

export const ordenInfinito = (formato: Formato): bigint =>
  ((1n << BigInt(formato.exponente)) - 1n) * enUnaVentana(formato);

/** El valor que tiene ese orden, o `null` si no es un número del formato. */
export function valorDeOrden(formato: Formato, orden: bigint): Racional | null {
  if (orden < 0n || orden >= ordenInfinito(formato)) return null;
  const cuantos = enUnaVentana(formato);
  const campo = orden / cuantos;
  const fraccion = orden % cuantos;
  if (campo === 0n && fraccion !== 0n && !formato.subnormales) return null;
  const [cifras, exponente] =
    campo === 0n
      ? [fraccion, exponenteMenor(formato)]
      : [cuantos + fraccion, Number(campo) - sesgoDe(formato)];
  return multiplicar(racional(cifras), potenciaDeDos(exponente - formato.fraccion));
}

/** El exponente de la mayor potencia de dos que no pasa de un número mayor que cero. */
function logaritmo({ n, d }: Racional): number {
  const estimado = n.toString(2).length - d.toString(2).length;
  return comparar({ n, d }, potenciaDeDos(estimado)) < 0 ? estimado - 1 : estimado;
}

export interface Ventana {
  /** La ventana va de dos elevado a este exponente hasta el doble. */
  readonly exponente: number;
  readonly clase: 'normal' | 'subnormal' | 'fuera';
}

/** En qué ventana cae un número. Los que no llegan al menor normal comparten la separación de la primera. */
export function ventanaDe(formato: Formato, valor: Racional): Ventana {
  const magnitud = absoluto(valor);
  const menor = exponenteMenor(formato);
  if (comparar(magnitud, potenciaDeDos(menor)) < 0) return { exponente: menor, clase: 'subnormal' };
  const exponente = logaritmo(magnitud);
  return { exponente, clase: exponente > exponenteMayor(formato) ? 'fuera' : 'normal' };
}

/** La distancia entre dos números seguidos en la ventana de `valor`. */
export function ulpDe(formato: Formato, valor: Racional): Racional {
  const { exponente } = ventanaDe(formato, valor);
  return potenciaDeDos(Math.min(exponente, exponenteMayor(formato)) - formato.fraccion);
}

export interface Vecinos {
  readonly abajo: bigint;
  /** El mismo que `abajo` si el número existe; el infinito si pasa del mayor. */
  readonly arriba: bigint;
}

/** Los dos números del formato entre los que está la magnitud de `valor`. */
export function vecinosDe(formato: Formato, valor: Racional): Vecinos {
  const magnitud = absoluto(valor);
  const infinito = ordenInfinito(formato);
  const { exponente, clase } = ventanaDe(formato, magnitud);
  if (clase === 'fuera') return { abajo: infinito - 1n, arriba: infinito };
  const cuantos = enUnaVentana(formato);
  if (clase === 'subnormal' && !formato.subnormales) {
    return { abajo: 0n, arriba: magnitud.n === 0n ? 0n : cuantos };
  }
  const cuenta = multiplicar(magnitud, potenciaDeDos(formato.fraccion - exponente));
  const cifras = parteEntera(cuenta);
  const abajo = clase === 'subnormal' ? cifras : cifras + BigInt(exponente + sesgoDe(formato) - 1) * cuantos;
  return { abajo, arriba: cuenta.d === 1n ? abajo : abajo + 1n };
}

export interface Redondeado {
  readonly negativo: boolean;
  readonly orden: bigint;
  /** Estaba a la misma distancia de los dos vecinos. */
  readonly empate: boolean;
}

/** El número del formato que representa a `valor` según el modo. */
export function redondear(formato: Formato, valor: Racional, modo: Modo): Redondeado {
  const negativo = valor.n < 0n;
  const magnitud = absoluto(valor);
  const { abajo, arriba } = vecinosDe(formato, magnitud);
  if (abajo === arriba) return { negativo, orden: abajo, empate: false };
  if (modo !== 'al-par') {
    const seAleja = modo === (negativo ? 'hacia-abajo' : 'hacia-arriba');
    return { negativo, orden: seAleja ? arriba : abajo, empate: false };
  }
  // El infinito se trata como el número que vendría detrás del mayor, que es lo que dice la norma.
  const tope = potenciaDeDos(exponenteMayor(formato) + 1);
  const cerca = comparar(
    restar(magnitud, valorDeOrden(formato, abajo) ?? CERO),
    restar(valorDeOrden(formato, arriba) ?? tope, magnitud),
  );
  const empate = cerca === 0;
  const elAbajo = cerca < 0 || (empate && abajo % 2n === 0n);
  return { negativo, orden: elAbajo ? abajo : arriba, empate };
}

/** Los bits de cada campo, escritos con ceros y unos. */
export interface Bits {
  readonly signo: string;
  readonly exponente: string;
  readonly fraccion: string;
}

export function bitsDe(formato: Formato, negativo: boolean, orden: bigint): Bits {
  const todos = orden.toString(2).padStart(formato.exponente + formato.fraccion, '0');
  return {
    signo: negativo ? '1' : '0',
    exponente: todos.slice(0, formato.exponente),
    fraccion: todos.slice(formato.exponente),
  };
}

export const ordenDeBits = ({ exponente, fraccion }: Bits): bigint => BigInt(`0b${exponente}${fraccion}`);
