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

export type NombreDeMetodo = 'echa' | 'dame' | 'compareTo';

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

const BUZON: ClaseGenerica = {
  nombre: 'Buzon',
  esInterfaz: false,
  variables: [{ nombre: 'T', cota: null }],
  padre: null,
  interfaces: [],
  metodos: [metodo('echa', [T], VOID), metodo('dame', [], T)],
};

const buzonQue = (nombre: string, tipo: TipoGenerico): ClaseGenerica => ({
  nombre,
  esInterfaz: false,
  variables: [],
  padre: clase('Buzon', tipo),
  interfaces: [],
  metodos: [metodo('echa', [tipo], VOID)],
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
  Buzon: {
    campos: ['private T valor;'],
    metodos: {
      echa: 'public void echa(T valor) { this.valor = valor; }',
      dame: 'public T dame() { return valor; }',
    },
  },
  Hucha: {
    campos: ['int total;'],
    metodos: { echa: 'public void echa(Integer valor) { total += valor; super.echa(valor); }' },
  },
  BuzonDeCartas: {
    campos: ['int letras;'],
    metodos: { echa: 'public void echa(String valor) { letras += valor.length(); super.echa(valor); }' },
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
  buzon: {
    titulo: 'Un buzón de textos',
    variable: 'buzon',
    clases: [BUZON],
    crea: clase('Buzon', STRING),
    vistas: { propia: clase('Buzon', STRING), generica: null, cruda: clase('Buzon') },
    promete: 'texto',
    dentro: null,
    cuenta: null,
  },
  hucha: {
    titulo: 'Una hucha, que además suma',
    variable: 'hucha',
    clases: [BUZON, buzonQue('Hucha', INTEGER)],
    crea: clase('Hucha'),
    vistas: { propia: clase('Hucha'), generica: clase('Buzon', INTEGER), cruda: clase('Buzon') },
    promete: 'entero',
    dentro: null,
    cuenta: 'total',
  },
  'buzon-de-cartas': {
    titulo: 'Un buzón de cartas, que cuenta las letras',
    variable: 'buzon',
    clases: [BUZON, buzonQue('BuzonDeCartas', STRING)],
    crea: clase('BuzonDeCartas'),
    vistas: { propia: clase('BuzonDeCartas'), generica: clase('Buzon', STRING), cruda: clase('Buzon') },
    promete: 'texto',
    dentro: null,
    cuenta: 'letras',
  },
} as const satisfies Record<string, Programa>;

export type NombreDePrograma = keyof typeof PROGRAMAS;
export const NOMBRES_DE_PROGRAMA = [
  'caja',
  'buzon',
  'hucha',
  'buzon-de-cartas',
] as const satisfies readonly NombreDePrograma[];

export const programaDe = (nombre: NombreDePrograma): Programa => PROGRAMAS[nombre];
