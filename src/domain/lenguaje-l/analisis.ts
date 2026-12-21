/**
 * El frente común de L: del texto al árbol con nombres y tipos, que es lo que ejecutan las demás etapas.
 */
import type { Programa } from './ast.ts';
import { comprobarTipos, type TiposComprobados } from './comprobador.ts';
import type { ErrorDeL } from './errores.ts';
import type { Ficha } from './fichas.ts';
import { partirEnFichas } from './lexico.ts';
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

const enOrden = (errores: readonly ErrorDeL[]): readonly ErrorDeL[] =>
  errores.toSorted((a, b) => a.tramo.inicio.indice - b.tramo.inicio.indice);

/**
 * Un carácter que L no conoce se salta, y a la sintaxis le falta entonces lo que había ahí. Esos errores de
 * rebote confunden, así que en una línea con errores de léxico no se da ninguno más.
 */
function sinRebotes(deLexico: readonly ErrorDeL[], deSintaxis: readonly ErrorDeL[]): readonly ErrorDeL[] {
  const lineas = new Set(deLexico.map(({ tramo }) => tramo.inicio.linea));
  return deSintaxis.filter(({ tramo }) => !lineas.has(tramo.inicio.linea));
}

export function analizar(fuente: string): Analisis {
  const { texto, fichas, errores: deLexico } = partirEnFichas(fuente);
  const { programa, errores: deSintaxis } = analizarSintaxis({ texto, fichas });
  if (deLexico.length + deSintaxis.length > 0) {
    const errores = enOrden([...deLexico, ...sinRebotes(deLexico, deSintaxis)]);
    return { texto, fichas, programa, nombres: null, tipos: null, errores, comprobado: null };
  }
  const nombres = resolverNombres(programa);
  const tipos = comprobarTipos({ texto, programa, nombres });
  const errores = enOrden([...nombres.errores, ...tipos.errores]);
  const comprobado = errores.length === 0 ? { texto, programa, nombres, tipos } : null;
  return { texto, fichas, programa, nombres, tipos, errores, comprobado };
}
