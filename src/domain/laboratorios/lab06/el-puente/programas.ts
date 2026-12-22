/** Las clases con las que se trabaja en la mesa, escritas en Java con genéricos. */
import { clase, INT, variable, VOID } from '../comun/genericos-java.ts';
import type { ClaseGenerica, MetodoGenerico, TipoGenerico } from '../comun/genericos-java.ts';

const T = variable('T');
const STRING = clase('String');
const INTEGER = clase('Integer');

const metodo = (
  nombre: NombreDeMetodo,
  parametros: MetodoGenerico['parametros'],
  devuelve: MetodoGenerico['devuelve'],
  abstracto = false,
): MetodoGenerico => ({ nombre, parametros, devuelve, abstracto });

export type NombreDeMetodo = 'poner' | 'dame' | 'compareTo';

/** La de `java.lang`, que ya está compilada. */
export const COMPARABLE: ClaseGenerica = {
  nombre: 'Comparable',
  esInterfaz: true,
  variables: [{ nombre: 'T', cota: null }],
  padre: null,
  interfaces: [],
  metodos: [metodo('compareTo', [T], INT, true)],
};

const CAJA: ClaseGenerica = {
  nombre: 'Caja',
  esInterfaz: false,
  variables: [{ nombre: 'T', cota: clase('Comparable', T) }],
  padre: null,
  interfaces: [clase('Comparable', clase('Caja', T))],
  metodos: [metodo('dame', [], T), metodo('compareTo', [clase('Caja', T)], INT)],
};

const NODO: ClaseGenerica = {
  nombre: 'Nodo',
  esInterfaz: false,
  variables: [{ nombre: 'T', cota: null }],
  padre: null,
  interfaces: [],
  metodos: [metodo('poner', [T], VOID), metodo('dame', [], T)],
};

const nodoDe = (nombre: string, tipo: TipoGenerico): ClaseGenerica => ({
  nombre,
  esInterfaz: false,
  variables: [],
  padre: clase('Nodo', tipo),
  interfaces: [],
  metodos: [metodo('poner', [tipo], VOID)],
});

/** El código que se ve en la mesa. Es el mismo que se compila para contrastarla. */
export const CODIGO: Readonly<
  Record<string, { readonly campos: readonly string[]; readonly metodos: Readonly<Record<string, string>> }>
> = {
  Caja: {
    campos: ['private final T valor;', 'public Caja(T valor) { this.valor = valor; }'],
    metodos: {
      dame: 'public T dame() { return valor; }',
      compareTo: 'public int compareTo(Caja<T> otra) { return valor.compareTo(otra.valor); }',
    },
  },
  Nodo: {
    campos: ['private T valor;'],
    metodos: {
      poner: 'public void poner(T valor) { this.valor = valor; }',
      dame: 'public T dame() { return valor; }',
    },
  },
  NodoDeEnteros: {
    campos: ['int suma;'],
    metodos: { poner: 'public void poner(Integer valor) { suma += valor; super.poner(valor); }' },
  },
  NodoDeTextos: {
    campos: ['int letras;'],
    metodos: { poner: 'public void poner(String valor) { letras += valor.length(); super.poner(valor); }' },
  },
};

/** Lo que se puede guardar o pasar como argumento. */
export const VALORES = {
  entero: { tipo: INTEGER, escrito: '42', enElError: 'int', cuenta: 42 },
  texto: { tipo: STRING, escrito: '"hola"', enElError: 'String', cuenta: 4 },
  caja: { tipo: clase('Caja', INTEGER), escrito: 'otra', enElError: 'Caja<Integer>', cuenta: 0 },
} as const satisfies Record<
  string,
  { tipo: TipoGenerico; escrito: string; enElError: string; cuenta: number }
>;
export type Valor = keyof typeof VALORES;
export const NOMBRES_DE_VALOR = ['entero', 'texto', 'caja'] as const satisfies readonly Valor[];

/**
 * El tipo con el que se declara la variable: la clase del objeto, su padre con el argumento puesto o el
 * padre sin argumento, que Java admite todavía por los programas anteriores a 2004.
 */
export const VISTAS = ['propia', 'generica', 'cruda'] as const;
export type Vista = (typeof VISTAS)[number];

export interface Programa {
  readonly titulo: string;
  readonly variable: string;
  readonly clases: readonly ClaseGenerica[];
  /** Lo que se escribe detrás de `new`. */
  readonly crea: TipoGenerico;
  readonly vistas: Readonly<Record<Vista, TipoGenerico | null>>;
  /** De qué tipo tiene que ser lo que se guarda. */
  readonly promete: 'entero' | 'texto';
  readonly dentro: Valor | null;
  /** El campo en el que la clase hija lleva su cuenta. */
  readonly cuenta: string | null;
}

export const PROGRAMAS = {
  caja: {
    titulo: 'Una caja que se compara con otras',
    variable: 'caja',
    clases: [COMPARABLE, CAJA],
    crea: clase('Caja', INTEGER),
    vistas: {
      propia: clase('Caja', INTEGER),
      generica: clase('Comparable', clase('Caja', INTEGER)),
      cruda: clase('Comparable'),
    },
    promete: 'entero',
    dentro: 'entero',
    cuenta: null,
  },
  nodo: {
    titulo: 'Un nodo de textos',
    variable: 'nodo',
    clases: [NODO],
    crea: clase('Nodo', STRING),
    vistas: { propia: clase('Nodo', STRING), generica: null, cruda: clase('Nodo') },
    promete: 'texto',
    dentro: null,
    cuenta: null,
  },
  'nodo-de-enteros': {
    titulo: 'Un nodo que además suma',
    variable: 'nodo',
    clases: [NODO, nodoDe('NodoDeEnteros', INTEGER)],
    crea: clase('NodoDeEnteros'),
    vistas: { propia: clase('NodoDeEnteros'), generica: clase('Nodo', INTEGER), cruda: clase('Nodo') },
    promete: 'entero',
    dentro: null,
    cuenta: 'suma',
  },
  'nodo-de-textos': {
    titulo: 'Un nodo que además cuenta letras',
    variable: 'nodo',
    clases: [NODO, nodoDe('NodoDeTextos', STRING)],
    crea: clase('NodoDeTextos'),
    vistas: { propia: clase('NodoDeTextos'), generica: clase('Nodo', STRING), cruda: clase('Nodo') },
    promete: 'texto',
    dentro: null,
    cuenta: 'letras',
  },
} as const satisfies Record<string, Programa>;

export type NombreDePrograma = keyof typeof PROGRAMAS;
export const NOMBRES_DE_PROGRAMA = [
  'caja',
  'nodo',
  'nodo-de-enteros',
  'nodo-de-textos',
] as const satisfies readonly NombreDePrograma[];

export const programaDe = (nombre: NombreDePrograma): Programa => PROGRAMAS[nombre];
