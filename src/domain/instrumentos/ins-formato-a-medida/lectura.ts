/** Lo que se deduce del estado, que solo guarda textos y números corrientes. */
import {
  bitsDe,
  exponenteMayor,
  exponenteMenor,
  ordenInfinito,
  redondear,
  ulpDe,
  valorDeOrden,
  vecinosDe,
  ventanaDe,
} from '../../numeros/formato.ts';
import type { Bits, Formato, Modo } from '../../numeros/formato.ts';
import {
  CERO,
  absoluto,
  clave,
  comparar,
  deClave,
  deTexto,
  dividir,
  escribir,
  negar,
  potenciaDeDos,
  racional,
  restar,
  sumar,
} from '../../numeros/racional.ts';
import type { Racional } from '../../numeros/racional.ts';

export const FASES = ['escrito', 'ventana', 'punto', 'vecinos', 'elegido', 'guardado'] as const;
export type Fase = (typeof FASES)[number];

/** Los órdenes de los dos números que rodean a la magnitud del escrito, como texto. */
export interface Vecinos {
  readonly abajo: string;
  readonly arriba: string;
}

export interface Guardado {
  readonly negativo: boolean;
  /** Sus bits sin el signo, leídos como un entero y escritos en decimal. */
  readonly orden: string;
  readonly empate: boolean;
  readonly bits: Bits;
}

export interface Estado {
  readonly formato: Formato;
  readonly modo: Modo;
  /** El número escrito, exacto («13/2»). Es `null` si no se pudo leer o si los bits no son un número. */
  readonly exacto: string | null;
  /** Si el número escrito es el −0. Como fracción exacta no se distingue del 0. */
  readonly menosCero: boolean;
  readonly fase: Fase;
  readonly vecinos: Vecinos | null;
  readonly resultado: Guardado | null;
}

const CIFRAS = 12;
export const decimal = (valor: Racional): string => escribir(valor, CIFRAS);

/** Lo escrito por una persona, como dato plano. */
export function valorEscrito(texto: string): string | null {
  const valor = deTexto(texto);
  return valor === null ? null : clave(valor);
}

export const esCero = (exacto: string | null): boolean => exacto === clave(CERO);

/** El número escrito, como se lee. */
export const escritoDe = ({ exacto, menosCero }: Pick<Estado, 'exacto' | 'menosCero'>): string | null =>
  exacto === null ? null : menosCero ? '−0' : decimal(deClave(exacto));

export const haLlegadoA = ({ fase }: Pick<Estado, 'fase'>, otra: Fase): boolean =>
  FASES.indexOf(fase) >= FASES.indexOf(otra);

/** Qué hay en un orden, con su signo y escrito para leerlo. */
export function nombrar(formato: Formato, negativo: boolean, orden: string): string {
  const cual = BigInt(orden);
  const infinito = ordenInfinito(formato);
  if (cual > infinito) return '`NaN`';
  if (cual === infinito) return negativo ? '−∞' : '+∞';
  return `${negativo ? '−' : ''}${decimal(valorDeOrden(formato, cual) ?? CERO)}`;
}

export function calcularVecinos(formato: Formato, exacto: Racional): Vecinos {
  const { abajo, arriba } = vecinosDe(formato, exacto);
  return { abajo: String(abajo), arriba: String(arriba) };
}

export const guardar = (formato: Formato, negativo: boolean, orden: bigint, empate = false): Guardado => ({
  negativo,
  orden: String(orden),
  empate,
  bits: bitsDe(formato, negativo, orden),
});

export function calcularGuardado(
  { formato, modo, menosCero }: Pick<Estado, 'formato' | 'modo' | 'menosCero'>,
  exacto: Racional,
): Guardado {
  const { negativo, orden, empate } = redondear(formato, exacto, modo);
  return guardar(formato, negativo || menosCero, orden, empate);
}

export interface Zona {
  readonly clase: 'cero' | 'normal' | 'subnormal' | 'hueco' | 'fuera';
  readonly exponente: number;
  /** Principio y final de la zona, sin signo. */
  readonly desde: Racional;
  readonly hasta: Racional;
  /** Distancia entre dos números seguidos. */
  readonly paso: Racional;
  /** Cuántos pasos hay del principio de la zona al número. */
  readonly pasos: Racional;
}

/** Dónde está el número dentro del formato. */
export function zonaDe(formato: Formato, exacto: Racional): Zona {
  const magnitud = absoluto(exacto);
  const { exponente, clase } = ventanaDe(formato, magnitud);
  const paso = ulpDe(formato, magnitud);
  if (clase === 'subnormal') {
    const nombre = magnitud.n === 0n ? 'cero' : formato.subnormales ? 'subnormal' : 'hueco';
    const hasta = potenciaDeDos(exponente);
    return { clase: nombre, exponente, desde: CERO, hasta, paso, pasos: dividir(magnitud, paso) };
  }
  const desde = potenciaDeDos(exponente);
  const pasos = dividir(restar(magnitud, desde), paso);
  return { clase, exponente, desde, hasta: potenciaDeDos(exponente + 1), paso, pasos };
}

/** El menor número normal y el sitio en el que acaba la última ventana. */
export const menorNormal = (formato: Formato): Racional => potenciaDeDos(exponenteMenor(formato));
export const finDeLaUltima = (formato: Formato): Racional => potenciaDeDos(exponenteMayor(formato) + 1);

/** Con el modo más cercano, desde dónde se guarda un infinito: a medio paso del mayor número. */
export function limiteDelInfinito(formato: Formato): Racional {
  const fin = finDeLaUltima(formato);
  return restar(fin, dividir(ulpDe(formato, fin), racional(2n)));
}

export interface Fallo {
  readonly error: Racional;
  readonly enUlps: Racional;
}

/** Lo que se equivoca lo guardado, o `null` si no es un número o todavía no hay nada guardado. */
export function falloDe({ formato, exacto, resultado }: Estado): Fallo | null {
  if (exacto === null || resultado === null) return null;
  const valor = valorDeOrden(formato, BigInt(resultado.orden));
  if (valor === null) return null;
  const numero = deClave(exacto);
  const error = absoluto(restar(resultado.negativo ? negar(valor) : valor, numero));
  return { error, enUlps: dividir(error, ulpDe(formato, numero)) };
}

export const noPasaDeMedia = ({ enUlps }: Fallo): boolean => comparar(enUlps, racional(1n, 2n)) <= 0;

/** El siguiente entero, para decir entre qué dos pasos está algo. */
export const masUno = (entero: bigint): Racional => sumar(racional(entero), racional(1n));
