/** Los programas en el lenguaje arroba que se compilan en la mesa. Son los de `ejemplos/compiladores-que-se-compilan`. */

export type Letra = 'n' | 'a' | 'v';
export type IdFuente = 'arroba' | 'con-v' | 'ensena' | 'con-recuerdos' | 'hola';

export interface Fuente {
  readonly id: IdFuente;
  readonly archivo: string;
  /** La línea que la distingue de las demás. */
  readonly linea: string;
  readonly que: string;
  /** Las letras que tiene que conocer quien la compile. */
  readonly usa: readonly Letra[];
  /** Las que conoce el compilador que sale, o nada si lo que sale no es un compilador. */
  readonly conoce: readonly Letra[] | null;
}

export const FUENTES: Readonly<Record<IdFuente, Fuente>> = {
  arroba: {
    id: 'arroba',
    archivo: 'arroba.arr',
    linea: "if (letra == 'n') return @n;",
    que: 'El compilador, escrito en el lenguaje que compila. No dice en ningún sitio cuánto vale `@n`.',
    usa: ['n', 'a'],
    conoce: ['n', 'a'],
  },
  'con-v': {
    id: 'con-v',
    archivo: 'con-v.arr',
    linea: "if (letra == 'v') return @v;",
    que: 'El compilador con una letra más, `@v`. Tampoco dice cuánto vale.',
    usa: ['n', 'a', 'v'],
    conoce: ['n', 'a', 'v'],
  },
  ensena: {
    id: 'ensena',
    archivo: 'ensena.arr',
    linea: "if (letra == 'v') return 11;",
    que: 'El mismo compilador, con el número escrito.',
    usa: ['n', 'a'],
    conoce: ['n', 'a', 'v'],
  },
  'con-recuerdos': {
    id: 'con-recuerdos',
    archivo: 'con-recuerdos.arr',
    linea: 'if (strncmp(t, bucle, sizeof bucle - 1) == 0) {',
    que: 'El compilador con unas líneas de más. Reconoce el programa que saluda y el código del propio compilador.',
    usa: ['n', 'a'],
    conoce: ['n', 'a'],
  },
  hola: {
    id: 'hola',
    archivo: 'hola.arr',
    linea: 'printf("hola%c", @n);',
    que: 'Un programa que saluda.',
    usa: ['n'],
    conoce: null,
  },
};

export const TODAS_LAS_FUENTES: readonly IdFuente[] = ['arroba', 'con-v', 'ensena', 'con-recuerdos', 'hola'];

export const NUMERO_DE: Readonly<Record<Letra, number>> = { n: 10, a: 64, v: 11 };
