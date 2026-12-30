/** Dónde va cada número y por dónde ha pasado la búsqueda. Todo sale del estado: aquí solo se junta. */
import { dentroDe, grupoDe, GRUPOS } from '#dominio/instrumentos/ins-arbol-van-emde-boas/arbol.ts';
import { acabada, arbolDe, NUMEROS } from '#dominio/instrumentos/ins-arbol-van-emde-boas/estado.ts';
import type { Estado } from '#dominio/instrumentos/ins-arbol-van-emde-boas/estado.ts';

export interface Numero {
  readonly numero: number;
  /** Está guardado. El menor de todos lo está, pero arriba, y no en su grupo. */
  readonly como: 'esta' | 'arriba' | 'falta';
  /** Es del que se busca el siguiente. */
  readonly esX: boolean;
  /** Es el que sale, y la búsqueda ya ha llegado a él. */
  readonly sale: boolean;
  /** Se ha mirado su casilla del array. */
  readonly mirada: boolean;
}

/** El que sale, si ya se sabe. */
export const loQueSale = (estado: Estado): number | null => (acabada(estado) ? estado.sale : null);

export function numeros(estado: Estado): readonly Numero[] {
  const { forma, numeros: guardados, x, miradas, hechas } = estado;
  const menor = forma === 'arbol' ? (arbolDe(estado)?.menor ?? null) : null;
  const casillas = new Set(
    miradas.slice(0, hechas).flatMap((mirada) => (mirada.en === 'array' ? [mirada.casilla] : [])),
  );
  const como = (numero: number): Numero['como'] => {
    if (numero === menor) return 'arriba';
    return guardados.includes(numero) ? 'esta' : 'falta';
  };
  return NUMEROS.map((numero) => ({
    numero,
    como: como(numero),
    esX: numero === x,
    sale: numero === loQueSale(estado),
    mirada: casillas.has(numero),
  }));
}

/** En qué puestos de la búsqueda se ha pasado por un árbol: el primero es el 1. Los de un bit van con el suyo. */
export const puestos = ({ miradas, hechas }: Estado, id: string): readonly number[] =>
  miradas
    .slice(0, hechas)
    .flatMap((mirada, i) => (mirada.en === 'arbol' && mirada.visita.donde === id ? [i + 1] : []));

export interface Grupo {
  readonly id: `grupo-${number}`;
  readonly cual: number;
  /** El resumen dice que tiene algo. */
  readonly conAlgo: boolean;
  /** Es el que ha dado el resumen. */
  readonly elegido: boolean;
  readonly numeros: readonly Numero[];
}

export function grupos(estado: Estado): readonly Grupo[] {
  const conAlgo = arbolDe(estado)?.grupos;
  const todos = numeros(estado);
  const sale = loQueSale(estado);
  const porElResumen = puestos(estado, 'resumen').length > 0 && sale !== null;
  return Array.from({ length: GRUPOS }, (_, cual) => ({
    id: `grupo-${cual}` satisfies `grupo-${number}`,
    cual,
    conAlgo: conAlgo?.has(cual) ?? false,
    elegido: porElResumen && grupoDe(sale) === cual,
    numeros: todos.filter(({ numero }) => grupoDe(numero) === cual),
  }));
}

/** Dos bits escritos: la mitad de un número de cuatro. */
export const enBits = (mitad: number): string => mitad.toString(2).padStart(2, '0');

/** Las dos mitades de un número: en qué grupo está y cuál es dentro. */
export const mitades = (numero: number): readonly [string, string] => [
  enBits(grupoDe(numero)),
  enBits(dentroDe(numero)),
];

/** Los saltos del array, de cada casilla mirada a la siguiente, en casillas de ancho uno. */
export function saltos({ x, miradas, hechas }: Estado): readonly (readonly [number, number])[] {
  const hasta = miradas.slice(0, hechas).flatMap((mirada) => (mirada.en === 'array' ? [mirada.casilla] : []));
  return hasta.map((casilla, i) => [hasta[i - 1] ?? x, casilla] as const);
}
