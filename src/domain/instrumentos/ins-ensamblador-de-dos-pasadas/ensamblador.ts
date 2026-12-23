/**
 * Un ensamblador de dos pasadas para la CPU mínima, con el cargador que coloca lo ensamblado.
 *
 * La primera pasada solo mira las etiquetas y apunta en qué celda cae cada una. La segunda traduce, y
 * pone una marca en los números que llevan dentro una dirección. Esas marcas son lo único que necesita el
 * cargador para poner el programa en otro sitio.
 */
import { CELDAS, codificar, ORDENES } from '#dominio/instrumentos/ins-cpu-minima/maquina.ts';
import type { Orden } from '#dominio/instrumentos/ins-cpu-minima/maquina.ts';

export interface Linea {
  readonly etiqueta: string | null;
  /** El nombre de una orden o un número que se guarda tal cual. */
  readonly que: Orden | number;
  /** El nombre que acompaña a la orden, si lleva alguno. */
  readonly nombre: string | null;
}

export interface Simbolo {
  readonly nombre: string;
  readonly celda: number;
}

export interface Traducida {
  readonly numero: number;
  /** Si dentro hay una dirección, y hay que sumarle la base al cargarlo. */
  readonly marca: boolean;
}

export type Fallo =
  | { readonly tipo: 'no-se-entiende' }
  | { readonly tipo: 'repetida' | 'sin-etiqueta'; readonly nombre: string }
  | { readonly tipo: 'no-cabe' };

const FORMA = /^(?:(?<etiqueta>[a-zñ]+):)?\s*(?<que>[A-Z]+|\d{1,3})(?:\s+(?<nombre>[a-zñ]+))?$/u;
const MAXIMO = 255;

/** Lo que dice una línea, o `null` si no tiene la forma de ninguna. */
export function leerLinea(texto: string): Linea | null {
  const partes = FORMA.exec(texto.trim())?.groups;
  if (partes === undefined) return null;
  const { etiqueta = null, que = '', nombre = null } = partes;
  if (/^\d/u.test(que)) {
    const numero = Number(que);
    return nombre === null && numero <= MAXIMO ? { etiqueta, que: numero, nombre } : null;
  }
  const orden = ORDENES.find((conocida) => conocida === que);
  if (orden === undefined) return null;
  return (orden === 'HALT') === (nombre === null) ? { etiqueta, que: orden, nombre } : null;
}

/** Lo que apunta la primera pasada al llegar a una línea. */
export function apuntar(tabla: readonly Simbolo[], texto: string, celda: number): readonly Simbolo[] | Fallo {
  const linea = leerLinea(texto);
  if (linea === null) return { tipo: 'no-se-entiende' };
  if (celda >= CELDAS) return { tipo: 'no-cabe' };
  const { etiqueta } = linea;
  if (etiqueta === null) return tabla;
  if (tabla.some(({ nombre }) => nombre === etiqueta)) return { tipo: 'repetida', nombre: etiqueta };
  return [...tabla, { nombre: etiqueta, celda }];
}

/** Lo que escribe la segunda pasada al llegar a una línea. */
export function traducir(tabla: readonly Simbolo[], texto: string): Traducida | Fallo {
  const linea = leerLinea(texto);
  if (linea === null) return { tipo: 'no-se-entiende' };
  const { que, nombre } = linea;
  if (typeof que === 'number') return { numero: que, marca: false };
  if (nombre === null) return { numero: codificar(que, 0), marca: false };
  const simbolo = tabla.find((conocido) => conocido.nombre === nombre);
  if (simbolo === undefined) return { tipo: 'sin-etiqueta', nombre };
  return { numero: codificar(que, simbolo.celda), marca: true };
}

/** Lo que el cargador deja en la memoria. Sin marca, el número pasa tal cual. */
export const recolocar = ({ numero, marca }: Traducida, base: number): number =>
  marca ? numero + base : numero;

export const esFallo = (resultado: object): resultado is Fallo => 'tipo' in resultado;

/** Las dos pasadas de una vez. */
export function ensamblarEntero(lineas: readonly string[]): readonly Traducida[] | Fallo {
  let tabla: readonly Simbolo[] = [];
  for (const [celda, texto] of lineas.entries()) {
    const despues = apuntar(tabla, texto, celda);
    if (esFallo(despues)) return despues;
    tabla = despues;
  }
  const traducidas: Traducida[] = [];
  for (const texto of lineas) {
    const traducida = traducir(tabla, texto);
    if (esFallo(traducida)) return traducida;
    traducidas.push(traducida);
  }
  return traducidas;
}
