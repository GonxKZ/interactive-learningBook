/**
 * El frente común de L: del texto al árbol con nombres y tipos, que es lo que ejecutan las demás etapas.
 */
import type { Programa } from './ast.ts';
import { comprobarTipos, type TiposComprobados } from './comprobador.ts';
import type { ErrorDeL } from './errores.ts';
import type { Ficha } from './fichas.ts';
import { demasiadoLargo } from './errores-de-lexico.ts';
import { partirEnFichas, type ResultadoLexico } from './lexico.ts';
import { PRINCIPIO, bytesDeTexto, tramoVacio, type Tramo } from './posicion.ts';
import { resolverNombres, type NombresResueltos } from './resolutor.ts';
import { analizarSintaxis } from './sintactico.ts';

/** Un programa sin errores. Las etapas que ejecutan o traducen solo aceptan esto. */
export interface ProgramaComprobado {
  readonly texto: string;
  readonly programa: Programa;
  readonly nombres: NombresResueltos;
  readonly tipos: TiposComprobados;
}

export interface Analisis {
  /** El texto en NFC. Las posiciones se miden sobre él. */
  readonly texto: string;
  readonly fichas: readonly [Ficha, ...Ficha[]];
  /** Si hay errores de sintaxis, solo las partes que se han podido leer. */
  readonly programa: Programa;
  /** `null` si no se ha llegado: con la sintaxis mal no se buscan nombres ni tipos. */
  readonly nombres: NombresResueltos | null;
  readonly tipos: TiposComprobados | null;
  /** En el orden del texto. */
  readonly errores: readonly ErrorDeL[];
  /** `null` si hay algún error. */
  readonly comprobado: ProgramaComprobado | null;
}

/** Los errores de varias etapas, en el orden del texto. */
export const enOrden = (errores: readonly ErrorDeL[]): readonly ErrorDeL[] =>
  errores.toSorted((a, b) => a.tramo.inicio.indice - b.tramo.inicio.indice);

/** Cuántas fichas acaban antes de un sitio y cuántas empiezan antes de otro. Están en orden: se busca partiendo. */
function fichasAntes(fichas: readonly Ficha[], sitio: (tramo: Tramo) => number, indice: number): number {
  let desde = 0;
  let hasta = fichas.length;
  while (desde < hasta) {
    const medio = Math.floor((desde + hasta) / 2);
    const tramo = fichas[medio]?.tramo;
    if (tramo !== undefined && sitio(tramo) <= indice) desde = medio + 1;
    else hasta = medio;
  }
  return desde;
}

/**
 * Un carácter que L no conoce se salta, y a la sintaxis le falta entonces lo que había ahí. Ese error es un
 * rebote y confunde, así que no se da: es el que está pegado a un hueco, sin ninguna ficha por medio. Un error
 * que señala un trozo largo habla de lo que está escrito, y ese se da siempre.
 */
export function sinRebotes(
  { fichas, huecos }: Pick<ResultadoLexico, 'fichas' | 'huecos'>,
  deSintaxis: readonly ErrorDeL[],
): readonly ErrorDeL[] {
  /** Las fichas que hay antes de un tramo y las que hay hasta que termina. */
  const entre = ({ inicio, fin }: Tramo): readonly [number, number] => [
    fichasAntes(fichas, (tramo) => tramo.fin.indice, inicio.indice),
    fichasAntes(fichas, (tramo) => tramo.inicio.indice + 1, fin.indice),
  ];
  const pegados = new Set(huecos.flatMap((hueco) => entre(hueco)));
  return deSintaxis.filter(({ tramo }) => {
    const [antes, hasta] = entre(tramo);
    if (hasta - antes > 2) return true;
    return !Array.from({ length: Math.max(0, hasta - antes) + 1 }, (_, i) => antes + i).some((lugar) =>
      pegados.has(lugar),
    );
  });
}

/** Cada byte de un programa da menos de tres de código, así que ningún salto pasa de los 65 535 que caben. */
export const BYTES_MAXIMOS = 25_000;

/** Un programa leído, bien o mal, antes de buscar sus nombres y sus tipos. */
export interface Lectura {
  readonly texto: string;
  readonly fichas: readonly [Ficha, ...Ficha[]];
  readonly programa: Programa;
  /** Los de léxico y los de sintaxis, sin rebotes y en orden. */
  readonly errores: readonly ErrorDeL[];
}

export function leerPrograma(fuente: string): Lectura {
  const bytes = bytesDeTexto(fuente);
  // Un texto enorme no se mira: no hay programa que sacar de él, y un editor se quedaría parado.
  if (bytes > BYTES_MAXIMOS)
    return { ...leerPrograma(''), errores: [demasiadoLargo(bytes, BYTES_MAXIMOS, tramoVacio(PRINCIPIO))] };
  const lexico = partirEnFichas(fuente);
  const { texto, fichas } = lexico;
  const { programa, errores } = analizarSintaxis(lexico);
  return { texto, fichas, programa, errores: enOrden([...lexico.errores, ...sinRebotes(lexico, errores)]) };
}

export function analizar(fuente: string): Analisis {
  const { texto, fichas, programa, errores: alLeer } = leerPrograma(fuente);
  if (alLeer.length > 0) {
    return { texto, fichas, programa, nombres: null, tipos: null, errores: alLeer, comprobado: null };
  }
  const nombres = resolverNombres(programa);
  const tipos = comprobarTipos({ texto, programa, nombres });
  const errores = enOrden([...nombres.errores, ...tipos.errores]);
  const comprobado = errores.length === 0 ? { texto, programa, nombres, tipos } : null;
  return { texto, fichas, programa, nombres, tipos, errores, comprobado };
}
