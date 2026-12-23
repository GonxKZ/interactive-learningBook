/**
 * Dónde guardan los intérpretes de árbol cada variable.
 *
 * El resolutor ya ha dado a cada una su ranura y ha apuntado cuáles usan otras funciones. Esas no pueden vivir
 * en el marco de una llamada, que desaparece cuando la función vuelve: van a una celda, y las funciones que la
 * comparten guardan su número.
 */
import type { ProgramaComprobado } from './analisis.ts';
import type { Caja } from './anfitrion.ts';
import type { FuncionConCuerpo } from './ast.ts';
import type { Simbolo } from './resolutor.ts';
import { buscar, en } from './tablas.ts';
import { CONSTANTES_DEL_ANFITRION, NATIVAS } from './tipos.ts';
import type { Valor, ValorClausura } from './valores.ts';

export interface Memoria {
  readonly globales: Valor[];
  readonly celdas: Valor[];
}

/** Lo que ocupa una llamada: un hueco para cada variable y las que se ha traído de fuera. */
export interface Marco {
  readonly ranuras: Valor[];
  /** En qué celda está cada variable suya que también usa otra función, por su ranura. */
  readonly celdaDe: number[];
  /** Las celdas de las variables de fuera, en el orden de las capturas. */
  readonly capturas: readonly number[];
}

export const marcoNuevo = (capturas: readonly number[] = []): Marco => ({
  ranuras: [],
  celdaDe: [],
  capturas,
});

/** Lo que valen los nombres que el programa encuentra ya puestos, en el orden de sus ranuras. */
export const globalesIniciales = ({ radio, lado }: Caja): Valor[] => [
  ...CONSTANTES_DEL_ANFITRION.map((nombre) => (nombre === 'RADIO' ? radio : lado)),
  ...NATIVAS.map((nombre) => ({ clase: 'nativa', nombre }) as const),
];

export function simboloDe({ nombres }: ProgramaComprobado, declaracion: number): Simbolo {
  return buscar(nombres.simbolos, buscar(nombres.declarados, declaracion));
}

/** Da a una variable su primer valor. Cada vez que se pasa por su declaración es una variable nueva. */
export function estrenar(
  { celdas }: Memoria,
  marco: Marco,
  { ranura, capturada }: Simbolo,
  valor: Valor,
): void {
  if (capturada) marco.celdaDe[ranura] = celdas.push(valor) - 1;
  else marco.ranuras[ranura] = valor;
}

/** Dónde está la variable a la que se refiere un nodo: en qué lista y en qué lugar. */
export function lugarDe(
  { nombres }: ProgramaComprobado,
  { globales, celdas }: Memoria,
  marco: Marco,
  nodo: number,
): readonly [lista: Valor[], lugar: number] {
  const uso = buscar(nombres.usos, nodo);
  if (uso.clase === 'sobrecargada') throw new TypeError(`\`${uso.nombre}\` no es un valor.`);
  if (uso.captura !== null) return [celdas, en(marco.capturas, uso.captura)];
  const { funcion, capturada, ranura } = buscar(nombres.simbolos, uso.simbolo);
  if (funcion === null) return [globales, ranura];
  return capturada ? [celdas, en(marco.celdaDe, ranura)] : [marco.ranuras, ranura];
}

/** El valor de una función: su código y las celdas de las variables que se lleva. */
export function clausura(
  { nombres }: ProgramaComprobado,
  marco: Marco,
  { id }: FuncionConCuerpo,
): ValorClausura {
  const { nombre, capturas } = buscar(nombres.funciones, id);
  const celdas = capturas.map(({ esLocal, indice }) => en(esLocal ? marco.celdaDe : marco.capturas, indice));
  return { clase: 'clausura', funcion: id, nombre, celdas };
}
