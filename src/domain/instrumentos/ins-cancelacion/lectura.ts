/** Lo que se deduce del estado: cuánto vale cada operación, sus cifras y lo que tendría que salir. */
import { redondearDecimal, ulpDecimal } from '../../numeros/decimal.ts';
import {
  CERO,
  absoluto,
  clave,
  comparar,
  deClave,
  dividir,
  escribir,
  exponenteDeDiez,
  multiplicar,
  potenciaDeDiez,
  racional,
  restar,
} from '../../numeros/racional.ts';
import type { Racional } from '../../numeros/racional.ts';

export const DATOS = ['a', 'b', 'c'] as const;
export type Dato = (typeof DATOS)[number];

/** Las operaciones, en el orden en que se hacen: b · b, 4 · a, 4a · c y la resta. */
export const OPERACIONES = ['cuadrado', 'cuatro-a', 'producto', 'resta'] as const;
export type Operacion = (typeof OPERACIONES)[number];

export interface Estado {
  readonly cifras: number;
  /** Los tres números como los escribió el lector, exactos («61/50»). */
  readonly escritos: Readonly<Record<Dato, string>>;
  /** Lo que ha guardado la máquina en las operaciones que ya se han hecho. */
  readonly guardados: Readonly<Partial<Record<Operacion, string>>>;
  /** Ya se ha puesto el resultado al lado del exacto. */
  readonly comparada: boolean;
}

export const MENOS_CIFRAS = 2;
export const MAS_CIFRAS = 7;
const EN_LETRAS = ['dos', 'tres', 'cuatro', 'cinco', 'seis', 'siete'];
export const enLetras = (cifras: number): string => EN_LETRAS[cifras - MENOS_CIFRAS] ?? String(cifras);

export const decimal = (valor: Racional): string => escribir(valor, 12);
const conTresCifras = (valor: Racional): string => decimal(redondearDecimal(valor, 3));
export const porcentaje = (parte: Racional, total: Racional): string =>
  `${conTresCifras(multiplicar(dividir(parte, absoluto(total)), racional(100n)))} %`;

export const datoDe = ({ escritos, cifras }: Estado, dato: Dato): Racional =>
  redondearDecimal(deClave(escritos[dato]), cifras);

export const guardadoDe = ({ guardados }: Estado, cual: Operacion): Racional | null => {
  const guardado = guardados[cual];
  return guardado === undefined ? null : deClave(guardado);
};

/** Los dos números con los que trabaja una operación. Lo que falta por calcular cuenta como cero. */
export function operandosDe(estado: Estado, cual: Operacion): readonly [Racional, Racional] {
  const deAntes = (operacion: Operacion): Racional => guardadoDe(estado, operacion) ?? CERO;
  switch (cual) {
    case 'cuadrado':
      return [datoDe(estado, 'b'), datoDe(estado, 'b')];
    case 'cuatro-a':
      return [racional(4n), datoDe(estado, 'a')];
    case 'producto':
      return [deAntes('cuatro-a'), datoDe(estado, 'c')];
    case 'resta':
      return [deAntes('cuadrado'), deAntes('producto')];
  }
}

/** Lo que daría una operación con sus dos números si no hubiera que redondear. */
export function sinRedondear(estado: Estado, cual: Operacion): Racional {
  const [uno, otro] = operandosDe(estado, cual);
  return cual === 'resta' ? restar(uno, otro) : multiplicar(uno, otro);
}

export const operar = (estado: Estado, cual: Operacion): Estado => ({
  ...estado,
  guardados: {
    ...estado.guardados,
    [cual]: clave(redondearDecimal(sinRedondear(estado, cual), estado.cifras)),
  },
});

export const operacionQueToca = (estado: Estado): Operacion | undefined =>
  OPERACIONES.find((cual) => guardadoDe(estado, cual) === null);

/** b² − 4ac con todas las cifras, a partir de los números que tiene la máquina. */
export function exactoDe(estado: Estado): Racional {
  const [a, b, c] = [datoDe(estado, 'a'), datoDe(estado, 'b'), datoDe(estado, 'c')];
  return restar(multiplicar(b, b), multiplicar(racional(4n), multiplicar(a, c)));
}

export const errorFinal = (estado: Estado): Racional =>
  absoluto(restar(guardadoDe(estado, 'resta') ?? CERO, exactoDe(estado)));

/** El error en ulps de la zona de un número, o `null` si ese número es cero. */
export const enUlps = (error: Racional, zona: Racional, cifras: number): string | null =>
  zona.n === 0n ? null : conTresCifras(dividir(error, ulpDecimal(zona, cifras)));

export interface CifraEnSuSitio {
  /** Cuenta unidades de diez elevado a este número. */
  readonly lugar: number;
  readonly digito: string;
}

/** Las cifras que ocupa un número guardado, con los ceros que completan el formato. */
export function cifrasDe(valor: Racional, cuantas: number): readonly CifraEnSuSitio[] {
  if (valor.n === 0n) return [{ lugar: 0, digito: '0' }];
  const magnitud = absoluto(valor);
  const primero = exponenteDeDiez(magnitud);
  const enteras = dividir(magnitud, potenciaDeDiez(primero + 1 - cuantas));
  const digitos = String(enteras.n);
  return Array.from({ length: cuantas }, (_, lugar) => ({
    lugar: primero - lugar,
    digito: digitos.charAt(lugar),
  }));
}

/** Los lugares en los que los dos productos llevan la misma cifra, contando solo desde la primera. */
export function lugaresIguales(estado: Estado): readonly number[] {
  const uno = guardadoDe(estado, 'cuadrado');
  const otro = guardadoDe(estado, 'producto');
  if (uno === null || otro === null || otro.n <= 0n) return [];
  const suyas = cifrasDe(otro, estado.cifras);
  const iguales: number[] = [];
  for (const [cual, { lugar, digito }] of cifrasDe(uno, estado.cifras).entries()) {
    const pareja = suyas[cual];
    if (pareja?.lugar !== lugar || pareja.digito !== digito) break;
    iguales.push(lugar);
  }
  return iguales;
}

const DOS = racional(2n);

/** Dos números del mismo signo y ninguno pasa del doble del otro. */
export const seParecen = (uno: Racional, otro: Racional): boolean =>
  uno.n * otro.n > 0n &&
  comparar(absoluto(uno), multiplicar(DOS, absoluto(otro))) <= 0 &&
  comparar(absoluto(otro), multiplicar(DOS, absoluto(uno))) <= 0;
