/**
 * Formatos binarios de coma flotante de cualquier tamaño, con las reglas de IEEE 754.
 *
 * Cada valor sin signo se nombra por su **orden**, que son sus bits leídos como un entero: el cero es el 0, el
 * siguiente es el 1, y así hasta el infinito. Al pasar de un orden al siguiente se pasa de un número al que
 * viene detrás, también cuando cambia la ventana. Todo lo demás sale de ahí.
 */
import { absoluto, comparar, multiplicar, parteEntera, potenciaDeDos, racional, restar } from './racional.ts';
import type { Racional } from './racional.ts';

export interface Formato {
  /** Bits del exponente. */
  readonly exponente: number;
  /** Bits de la fracción, sin contar el que se da por sabido. */
  readonly fraccion: number;
  /** Sin ellos, entre el cero y el menor número normal no hay nada. */
  readonly subnormales: boolean;
  /** Los bits que serían del infinito son números corrientes, y solo queda un `NaN`, con todo a unos. */
  readonly sinInfinitos?: true;
}

export const binary16: Formato = { exponente: 5, fraccion: 10, subnormales: true };
export const binary32: Formato = { exponente: 8, fraccion: 23, subnormales: true };
export const binary64: Formato = { exponente: 11, fraccion: 52, subnormales: true };

export const bfloat16: Formato = { exponente: 8, fraccion: 7, subnormales: true };
export const e5m2: Formato = { exponente: 5, fraccion: 2, subnormales: true };
export const e4m3: Formato = { exponente: 4, fraccion: 3, subnormales: true, sinInfinitos: true };

export const MODOS = ['al-par', 'hacia-cero', 'hacia-arriba', 'hacia-abajo'] as const;
/** Al más cercano con los empates al par, y los tres modos dirigidos. */
export type Modo = (typeof MODOS)[number];

const entre = (valor: number, menor: number, mayor: number): boolean =>
  Number.isInteger(valor) && valor >= menor && valor <= mayor;

/** Con un solo bit de exponente no queda ninguno para los números normales. */
export const esValido = ({ exponente, fraccion }: Formato): boolean =>
  entre(exponente, 2, 11) && entre(fraccion, 1, 52);

export const sesgoDe = ({ exponente }: Formato): number => 2 ** (exponente - 1) - 1;
export const exponenteMayor = (formato: Formato): number =>
  sesgoDe(formato) + (formato.sinInfinitos === true ? 1 : 0);
export const exponenteMenor = (formato: Formato): number => 1 - sesgoDe(formato);

/** Cuántos números hay en una ventana. */
const enUnaVentana = ({ fraccion }: Formato): bigint => 1n << BigInt(fraccion);

/** El primer orden que ya no es un número: el del infinito o, si el formato no lo tiene, el del `NaN`. */
export function ordenInfinito(formato: Formato): bigint {
  const ultimaVentana = ((1n << BigInt(formato.exponente)) - 1n) * enUnaVentana(formato);
  return formato.sinInfinitos === true ? ultimaVentana + enUnaVentana(formato) - 1n : ultimaVentana;
}

/** El valor que tiene ese orden, o `null` si no es un número del formato. */
export function valorDeOrden(formato: Formato, orden: bigint): Racional | null {
  if (orden < 0n || orden >= ordenInfinito(formato)) return null;
  const esSubnormal = orden > 0n && orden < enUnaVentana(formato);
  return esSubnormal && !formato.subnormales ? null : leerOrden(formato, orden);
}

/** Lo que valdrían unos bits si todos los patrones fueran números. */
function leerOrden(formato: Formato, orden: bigint): Racional {
  const cuantos = enUnaVentana(formato);
  const campo = orden / cuantos;
  const fraccion = orden % cuantos;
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
  // Sin infinitos, el hueco del `NaN` está dentro de la última ventana.
  if (abajo >= infinito) return { abajo: infinito - 1n, arriba: infinito };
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
  const cerca = comparar(
    restar(magnitud, leerOrden(formato, abajo)),
    restar(leerOrden(formato, arriba), magnitud),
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
