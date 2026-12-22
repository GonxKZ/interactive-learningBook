/**
 * Los seis algoritmos del capítulo, ejecutados de verdad y con un contador en la operación que arrastra a
 * todas las demás. Son los mismos que los de `ejemplos/coste-y-complejidad/`.
 */
import { barajar, crearAzar } from '#dominio/azar/azar.ts';

export const ALGORITMOS = [
  'uno-a-uno',
  'por-mitades',
  'insercion',
  'mezcla',
  'fib-recursiva',
  'fib-con-tabla',
] as const;
export type Algoritmo = (typeof ALGORITMOS)[number];

/** Cómo viene la lista. Solo les importa a los que ordenan. */
export type Entrada = 'en-orden' | 'al-reves' | 'al-azar';

export interface Prueba {
  readonly algoritmo: Algoritmo;
  readonly entrada: Entrada;
  readonly semilla: number;
}

export function prepararLista(entrada: Entrada, n: number, semilla: number): readonly number[] {
  const enOrden = Array.from({ length: n }, (_, i) => i);
  if (entrada === 'en-orden') return enOrden;
  return entrada === 'al-reves' ? enOrden.toReversed() : barajar(crearAzar(semilla), enOrden).valor;
}

/** Busca un número menor que todos. Se queda siempre con la mitad de la izquierda, que nunca es la menor. */
function porMitades(n: number): number {
  let mirados = 0;
  for (let quedan = n; quedan > 0; quedan = Math.floor(quedan / 2)) mirados += 1;
  return mirados;
}

function insercion(lista: readonly number[]): number {
  const cartas = [...lista];
  let comparaciones = 0;
  for (const [i, carta] of lista.entries()) {
    let j = i;
    for (; j > 0; j -= 1) {
      comparaciones += 1;
      const anterior = cartas[j - 1] ?? carta;
      if (anterior <= carta) break;
      cartas[j] = anterior;
    }
    cartas[j] = carta;
  }
  return comparaciones;
}

function mezcla(lista: readonly number[]): { readonly ordenada: readonly number[]; readonly pasos: number } {
  if (lista.length < 2) return { ordenada: lista, pasos: 0 };
  const mitad = Math.floor(lista.length / 2);
  const izquierda = mezcla(lista.slice(0, mitad));
  const derecha = mezcla(lista.slice(mitad));
  const ordenada: number[] = [];
  let pasos = izquierda.pasos + derecha.pasos;
  let i = 0;
  let j = 0;
  for (;;) {
    const una = izquierda.ordenada[i];
    const otra = derecha.ordenada[j];
    if (una === undefined || otra === undefined) break;
    pasos += 1;
    if (una <= otra) {
      ordenada.push(una);
      i += 1;
    } else {
      ordenada.push(otra);
      j += 1;
    }
  }
  return {
    ordenada: [...ordenada, ...izquierda.ordenada.slice(i), ...derecha.ordenada.slice(j)],
    pasos,
  };
}

function llamadasDeFib(n: number): number {
  let llamadas = 0;
  const fib = (k: number): number => {
    llamadas += 1;
    return k < 2 ? k : fib(k - 1) + fib(k - 2);
  };
  fib(n);
  return llamadas;
}

export function contar({ algoritmo, entrada, semilla }: Prueba, n: number): number {
  switch (algoritmo) {
    case 'uno-a-uno':
      return n;
    case 'por-mitades':
      return porMitades(n);
    case 'insercion':
      return insercion(prepararLista(entrada, n, semilla));
    case 'mezcla':
      return mezcla(prepararLista(entrada, n, semilla)).pasos;
    case 'fib-recursiva':
      return llamadasDeFib(n);
    case 'fib-con-tabla':
      return Math.max(0, n - 1);
  }
}

/** El doble del siguiente número de Fibonacci, menos uno. */
function formulaDeFib(n: number): number {
  let [este, siguiente] = [0, 1];
  for (let i = 0; i < n; i += 1) [este, siguiente] = [siguiente, este + siguiente];
  return 2 * siguiente - 1;
}

const parejas = (n: number): number => (n * (n - 1)) / 2;

/** Los pasos que no puede pasar, según la teoría. */
export function tope({ algoritmo, entrada }: Pick<Prueba, 'algoritmo' | 'entrada'>, n: number): number {
  switch (algoritmo) {
    case 'uno-a-uno':
      return n;
    case 'por-mitades':
      return Math.floor(Math.log2(n)) + 1;
    case 'insercion':
      return entrada === 'en-orden' ? n - 1 : parejas(n);
    case 'mezcla':
      return n * Math.ceil(Math.log2(n));
    case 'fib-recursiva':
      return formulaDeFib(n);
    case 'fib-con-tabla':
      return Math.max(0, n - 1);
  }
}

/** Una mezcla no acaba hasta gastar una mitad entera, y lo menos que puede gastar es la pequeña. */
function mezclaSinSorpresas(n: number): number {
  const pequena = Math.floor(n / 2);
  return n < 2 ? 0 : pequena + mezclaSinSorpresas(pequena) + mezclaSinSorpresas(n - pequena);
}

/** Los pasos de los que no puede bajar. */
export function suelo({ algoritmo, entrada }: Pick<Prueba, 'algoritmo' | 'entrada'>, n: number): number {
  if (algoritmo === 'insercion') return entrada === 'al-reves' ? parejas(n) : n - 1;
  if (algoritmo === 'mezcla') return mezclaSinSorpresas(n);
  return tope({ algoritmo, entrada }, n);
}
