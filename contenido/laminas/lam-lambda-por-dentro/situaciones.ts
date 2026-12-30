/**
 * Una lambda que suma en `total` los números que pasan de `tope`, y lo que cambia según lo que se ponga entre sus corchetes.
 * De cada captura, el objeto guarda un número o dónde está la variable, y con eso se sabe qué hace cada llamada. Los programas
 * están en `ejemplos/paquetes-y-lambdas/por-dentro` y `despues`, y lo que escriben con GCC y con Clang se compara con lo que
 * sale de aquí en `pruebas/laminas/lam-lambda-por-dentro.prueba.ts`.
 */

/** Cómo se lleva la lambda una variable: copiada, por referencia, o con un número que se le da ahí mismo. */
export type Captura = 'copia' | 'referencia' | { readonly vale: number };
export interface Lambda {
  /** Con `null`, a quien la ha escrito se le ha olvidado ponerlo entre los corchetes. */
  readonly tope: Captura | null;
  readonly total: Captura;
  readonly mutable: boolean;
}
/** Una lambda que compila. De las otras no hay objeto ni llamadas. */
export type Valida = Lambda & { readonly tope: Captura };
export type Variable = 'tope' | 'total';

/** Lo que va en ocho bytes del objeto: un número suyo, o dónde está la variable de fuera. */
export type Dentro = number | 'fuera';
export type Objeto = Readonly<Record<Variable, Dentro>>;
export interface Mundo extends Readonly<Record<Variable, number>> {
  readonly objetos: readonly Objeto[];
  /** Si el bloque que tenía las dos variables ha acabado. Lo que haya en su sitio ya no es suyo. */
  readonly acabado: boolean;
}

/** Con 10 y con 0 empieza el programa. */
const [TOPE, TOTAL] = [10, 0];

/** La función usa las dos variables, y a `total` le suma. Una captura copiada solo se puede cambiar con `mutable`. */
export const compila = (lambda: Lambda): lambda is Valida =>
  lambda.tope !== null && (lambda.total === 'referencia' || lambda.mutable);

const alCrearla = (como: Captura, ahora: number): Dentro =>
  como === 'copia' ? ahora : como === 'referencia' ? 'fuera' : como.vale;
export const crear = (lambda: Valida): Mundo => ({
  tope: TOPE,
  total: TOTAL,
  objetos: [{ tope: alCrearla(lambda.tope, TOPE), total: alCrearla(lambda.total, TOTAL) }],
  acabado: false,
});

/** Lo que encuentra la función cuando la llaman con un objeto. */
export function loQueVe(mundo: Mundo, cual: number): Readonly<Record<Variable, number>> {
  const { tope = 'fuera', total = 'fuera' } = mundo.objetos[cual] ?? {};
  return {
    tope: tope === 'fuera' ? mundo.tope : tope,
    total: total === 'fuera' ? mundo.total : total,
  };
}

export interface Llamada {
  readonly con: number;
  /** A la lambda, con 0, o a su copia. */
  readonly a: 0 | 1;
  /** El compilador ha guardado el número que se pasa en el sitio en el que estuvo `total`. */
  readonly encima?: true;
}
export type Suceso = Llamada | { readonly nuevoTope: number } | 'se copia' | 'acaba el bloque';
export const esLlamada = (suceso: Suceso | undefined): suceso is Llamada =>
  typeof suceso === 'object' && 'con' in suceso;

/** Cómo está todo cuando el número acaba de llegar, antes de que la función haga nada. */
export const alLlegar = (mundo: Mundo, { con, encima }: Llamada): Mundo =>
  encima === true ? { ...mundo, total: con } : mundo;
export const pasaDelTope = (mundo: Mundo, { con, a }: Llamada): boolean => con > loQueVe(mundo, a).tope;

export function tras(mundo: Mundo, suceso: Suceso): Mundo {
  if (suceso === 'se copia') return { ...mundo, objetos: [...mundo.objetos, ...mundo.objetos.slice(0, 1)] };
  if (suceso === 'acaba el bloque') return { ...mundo, acabado: true };
  if (!esLlamada(suceso)) return { ...mundo, tope: suceso.nuevoTope };
  const { con, a } = suceso;
  const antes = alLlegar(mundo, suceso);
  if (!pasaDelTope(antes, suceso)) return antes;
  const queda = loQueVe(antes, a).total + con;
  return antes.objetos[a]?.total === 'fuera'
    ? { ...antes, total: queda }
    : { ...antes, objetos: antes.objetos.map((uno, i) => (i === a ? { ...uno, total: queda } : uno)) };
}
export const mundoTras = (lambda: Valida, sucesos: readonly Suceso[]): Mundo =>
  sucesos.reduce(tras, crear(lambda));

/** La función acaba con `return total;`, así que devuelve lo que vea en él. */
export const loQueDevuelve = (despues: Mundo, { a }: Llamada): number => loQueVe(despues, a).total;

export interface Situacion {
  /** Con `null` no hay nada entre los corchetes, y la función solo dice si el número pasa de 10. */
  readonly lambda: Lambda | null;
  readonly sucesos: readonly Suceso[];
}
const con = (numero: number, a: Llamada['a'] = 0): Llamada => ({ con: numero, a });
const BASE: Valida = { tope: 'copia', total: 'referencia', mutable: false };
const CON_LA_CUENTA_DENTRO: Valida = { tope: 'copia', total: 'copia', mutable: true };
/** El mismo programa para todas las que se comparan: se llama con 12, se sube el tope y se llama con 15. */
const EL_PROGRAMA: readonly Suceso[] = [con(12), { nuevoTope: 20 }, con(15)];
const CON_COPIA: readonly Suceso[] = ['se copia', con(12), con(15, 1)];

export const SITUACIONES = {
  compilarla: { lambda: BASE, sucesos: [] },
  crearla: { lambda: BASE, sucesos: [con(12)] },
  llamarla: { lambda: BASE, sucesos: [con(12), con(3)] },
  'tope-nuevo': { lambda: BASE, sucesos: EL_PROGRAMA },
  'por-referencia': { lambda: { ...BASE, tope: 'referencia' }, sucesos: EL_PROGRAMA },
  'por-copia': { lambda: { ...BASE, total: 'copia' }, sucesos: [con(12)] },
  olvidada: { lambda: { ...BASE, tope: null }, sucesos: [con(12)] },
  'con-mutable': { lambda: CON_LA_CUENTA_DENTRO, sucesos: EL_PROGRAMA },
  'un-valor-nuevo': { lambda: { ...BASE, tope: { vale: 20 } }, sucesos: [con(12)] },
  copiarla: { lambda: BASE, sucesos: CON_COPIA },
  'copiar-la-mutable': { lambda: CON_LA_CUENTA_DENTRO, sucesos: CON_COPIA },
  'sin-capturas': { lambda: null, sucesos: [con(12), con(3, 1)] },
  'demasiado-tarde': { lambda: BASE, sucesos: [con(12), 'acaba el bloque', { ...con(15), encima: true }] },
} as const satisfies Readonly<Record<string, Situacion>>;
export type Cual = keyof typeof SITUACIONES;
