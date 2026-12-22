/** Lo que se deduce del estado: el árbol, lo que tendría que salir y cuánto se puede equivocar. */
import { cotaDeSumas, maximoErrorRelativo, redondearDecimal, ulpDecimal } from '../../numeros/decimal.ts';
import {
  CERO,
  absoluto,
  clave,
  comparar,
  deClave,
  dividir,
  escribir,
  multiplicar,
  restar,
  sumar,
} from '../../numeros/racional.ts';
import type { Racional } from '../../numeros/racional.ts';

export const MANERAS = ['adelante', 'atras', 'pequenos-primero', 'parejas'] as const;
export type Manera = (typeof MANERAS)[number];

export interface Nodo {
  readonly id: string;
  /** Lo que guarda la máquina, exacto («62/5»). */
  readonly valor: string;
  /** Lo que valdría sin redondear esta vez: el número escrito o la suma de los dos hijos. */
  readonly sinRedondear: string;
  /** Los dos sumandos, o `null` si es un número de la lista. */
  readonly hijos: readonly [string, string] | null;
}

export interface Estado {
  readonly cifras: number;
  readonly manera: Manera;
  /** Los números de la lista y, detrás, las sumas en el orden en que se han hecho. */
  readonly nodos: readonly Nodo[];
  /** Lo que queda por juntar, en el orden en que está puesto. */
  readonly raices: readonly string[];
}

export const CUANTOS = { minimo: 2, maximo: 16 } as const;
export const MENOS_CIFRAS = 2;
export const MAS_CIFRAS = 7;

export const decimal = (valor: Racional): string => escribir(valor, 12);

const CIFRAS_DE_UN_TOPE = 3;
export const aproximado = (valor: Racional): string => decimal(redondearDecimal(valor, CIFRAS_DE_UN_TOPE));

/** Un tope se escribe redondeado hacia arriba. Hacia abajo dejaría de serlo. */
export function tope(valor: Racional): string {
  if (valor.n === 0n) return '0';
  const cerca = redondearDecimal(valor, CIFRAS_DE_UN_TOPE);
  const queda = comparar(cerca, valor) < 0;
  return decimal(queda ? sumar(cerca, ulpDecimal(valor, CIFRAS_DE_UN_TOPE)) : cerca);
}

export const nodoDe = ({ nodos }: Estado, id: string): Nodo | undefined =>
  nodos.find((nodo) => nodo.id === id);

export const valorDe = (estado: Estado, id: string): Racional =>
  deClave(nodoDe(estado, id)?.valor ?? clave(CERO));

/** El nodo y todo lo que tiene debajo, él primero. */
export function rama(estado: Estado, id: string): readonly Nodo[] {
  const nodo = nodoDe(estado, id);
  if (nodo === undefined) return [];
  return [nodo, ...(nodo.hijos ?? []).flatMap((hijo) => rama(estado, hijo))];
}

export const hojasDe = (estado: Estado, id: string): readonly Nodo[] =>
  rama(estado, id).filter(({ hijos }) => hijos === null);

export const padreDe = ({ nodos }: Estado, id: string): Nodo | undefined =>
  nodos.find(({ hijos }) => hijos?.includes(id) ?? false);

/** Por cuántas sumas ha pasado ya. */
export function sumasDe(estado: Estado, id: string): number {
  const padre = padreDe(estado, id);
  return padre === undefined ? 0 : 1 + sumasDe(estado, padre.id);
}

/** Las sumas que hay desde un nodo hasta el número que tiene más hondo. */
export function alturaDe(estado: Estado, id: string): number {
  const hijos = nodoDe(estado, id)?.hijos ?? null;
  return hijos === null ? 0 : 1 + Math.max(...hijos.map((hijo) => alturaDe(estado, hijo)));
}

const totalDe = (estado: Estado, id: string, medir: (valor: Racional) => Racional): Racional =>
  hojasDe(estado, id)
    .map(({ valor }) => medir(deClave(valor)))
    .reduce(sumar, CERO);

export const sumaExactaDe = (estado: Estado, id: string): Racional => totalDe(estado, id, (valor) => valor);
export const errorDe = (estado: Estado, id: string): Racional =>
  absoluto(restar(valorDe(estado, id), sumaExactaDe(estado, id)));

/** γ · Σ|x|, con las sumas del número que más ha sufrido. Sin cota si se pide lo que no se puede asegurar. */
export function cotaDe(estado: Estado, id: string): Racional | null {
  const gamma = cotaDeSumas(alturaDe(estado, id), maximoErrorRelativo(estado.cifras));
  return gamma === null ? null : multiplicar(gamma, totalDe(estado, id, absoluto));
}

/** Σ|x| / |Σx|, o `null` si la suma es cero. */
export function condicionamientoDe(estado: Estado, id: string): Racional | null {
  const exacta = absoluto(sumaExactaDe(estado, id));
  return exacta.n === 0n ? null : dividir(totalDe(estado, id, absoluto), exacta);
}

export const seSaleDeLaCota = (estado: Estado, id: string): boolean => {
  const cota = cotaDe(estado, id);
  return cota !== null && comparar(errorDe(estado, id), cota) > 0;
};

const deMenorAMayor =
  (estado: Estado) =>
  (uno: string, otro: string): number =>
    comparar(absoluto(valorDe(estado, uno)), absoluto(valorDe(estado, otro)));

/** Los dos que tocan ahora según la manera de sumar, o `null` si ya no quedan dos. */
export function parejaQueToca(estado: Estado): readonly [string, string] | null {
  const { raices, manera } = estado;
  const alturas = raices.map((id) => alturaDe(estado, id));
  switch (manera) {
    case 'adelante':
      return dos(raices);
    case 'atras':
      return dos(raices.toReversed());
    case 'pequenos-primero': {
      const acumulada = raices.filter((id) => nodoDe(estado, id)?.hijos !== null).at(-1);
      const resto = raices.filter((id) => id !== acumulada).toSorted(deMenorAMayor(estado));
      return dos(acumulada === undefined ? resto : [acumulada, ...resto]);
    }
    case 'parejas': {
      const rondas = alturas.slice(1).map((altura, cual) => Math.max(altura, alturas[cual] ?? 0));
      return dos(raices.slice(Math.max(0, rondas.indexOf(Math.min(...rondas)))));
    }
  }
}

function dos([uno, otro]: readonly string[]): readonly [string, string] | null {
  return uno === undefined || otro === undefined ? null : [uno, otro];
}

export function ponerEnFila(valores: readonly Racional[], manera: Manera, cifras: number): Estado {
  const nodos = valores.map((valor, lugar) => ({
    id: `numero-${String(lugar + 1)}`,
    valor: clave(redondearDecimal(valor, cifras)),
    sinRedondear: clave(valor),
    hijos: null,
  }));
  return { cifras, manera, nodos, raices: nodos.map(({ id }) => id) };
}

/** Suma dos de los que quedan. El resultado ocupa el sitio del primero. */
export function juntar(estado: Estado, uno: string, otro: string): { estado: Estado; nueva: Nodo } {
  const { nodos, raices, cifras } = estado;
  const exacta = sumar(valorDe(estado, uno), valorDe(estado, otro));
  const hechas = nodos.filter(({ hijos }) => hijos !== null).length;
  const nueva: Nodo = {
    id: `suma-${String(hechas + 1)}`,
    valor: clave(redondearDecimal(exacta, cifras)),
    sinRedondear: clave(exacta),
    hijos: [uno, otro],
  };
  return {
    estado: {
      ...estado,
      nodos: [...nodos, nueva],
      raices: raices.filter((id) => id !== otro).map((id) => (id === uno ? nueva.id : id)),
    },
    nueva,
  };
}
