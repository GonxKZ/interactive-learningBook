/** Tres maneras de repetir en Scheme. Cada una dice qué hace con sus argumentos: acabar, o llamar a otra. */

export type IdPrograma = 'suma' | 'suma-y-sigue' | 'par-o-impar';

export type Resultado = number | boolean;

export type Paso =
  | { readonly tipo: 'acaba'; readonly valor: Resultado }
  | {
      readonly tipo: 'llama';
      readonly funcion: string;
      readonly argumentos: readonly number[];
      /** Lo que se hará con lo que devuelva. Sin nada pendiente, la llamada es de cola. */
      readonly pendiente: number | null;
    };

interface Programa {
  readonly titulo: string;
  readonly entrada: string;
  readonly argumentos: (n: number) => readonly number[];
  readonly funciones: Readonly<
    Record<string, { readonly codigo: string; readonly da: (n: number, llevo: number) => Paso }>
  >;
  /** Lo que tiene que salir, calculado sin repetir nada. */
  readonly debe: (n: number) => Resultado;
}

const llama = (funcion: string, argumentos: readonly number[], pendiente: number | null = null): Paso => ({
  tipo: 'llama',
  funcion,
  argumentos,
  pendiente,
});
const acaba = (valor: Resultado): Paso => ({ tipo: 'acaba', valor });
const gauss = (n: number): number => (n * (n + 1)) / 2;

export const PROGRAMAS: Readonly<Record<IdPrograma, Programa>> = {
  suma: {
    titulo: 'Suma los números de `n` a 1 y deja cada suma para la vuelta',
    entrada: 'suma',
    argumentos: (n) => [n],
    funciones: {
      suma: {
        codigo: '(define (suma n) (if (= n 0) 0 (+ n (suma (- n 1)))))',
        da: (n) => (n === 0 ? acaba(0) : llama('suma', [n - 1], n)),
      },
    },
    debe: gauss,
  },
  'suma-y-sigue': {
    titulo: 'Suma los números de `n` a 1 y lleva la suma consigo',
    entrada: 'suma-y-sigue',
    argumentos: (n) => [n, 0],
    funciones: {
      'suma-y-sigue': {
        codigo: '(define (suma-y-sigue n llevo) (if (= n 0) llevo (suma-y-sigue (- n 1) (+ llevo n))))',
        da: (n, llevo) => (n === 0 ? acaba(llevo) : llama('suma-y-sigue', [n - 1, llevo + n])),
      },
    },
    debe: gauss,
  },
  'par-o-impar': {
    titulo: 'Dice si `n` es par, con dos funciones que se llaman la una a la otra',
    entrada: 'par?',
    argumentos: (n) => [n],
    funciones: {
      'par?': {
        codigo: '(define (par? n) (if (= n 0) #t (impar? (- n 1))))',
        da: (n) => (n === 0 ? acaba(true) : llama('impar?', [n - 1])),
      },
      'impar?': {
        codigo: '(define (impar? n) (if (= n 0) #f (par? (- n 1))))',
        da: (n) => (n === 0 ? acaba(false) : llama('par?', [n - 1])),
      },
    },
    debe: (n) => n % 2 === 0,
  },
};

/** Como lo escribe Scheme: los números tal cual, y verdadero y falso con almohadilla. */
export const escribir = (valor: Resultado): string =>
  typeof valor === 'number' ? String(valor) : valor ? '#t' : '#f';
