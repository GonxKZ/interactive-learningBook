/** Los valores de L mientras un programa se ejecuta, iguales para todas las implementaciones. */
import { escribirTexto } from './arbol.ts';
import type { Nativa } from './tipos.ts';

export interface ValorEstructura {
  readonly clase: 'estructura';
  /** Qué estructura es, por su número en la tabla de tipos. */
  readonly numero: number;
  readonly nombre: string;
  /** En el orden en que se declararon. */
  readonly campos: readonly Valor[];
}

/** Una función del programa con las variables de fuera que se lleva consigo. */
export interface ValorClausura {
  readonly clase: 'clausura';
  /** El nodo de la función. */
  readonly funcion: number;
  /** Vacío si es una función sin nombre. */
  readonly nombre: string;
  /** Las celdas que comparte con otras funciones, en el orden de sus capturas. */
  readonly celdas: readonly number[];
}

export interface ValorNativo {
  readonly clase: 'nativa';
  readonly nombre: Nativa;
}

/** `null` es lo que devuelve una función que no devuelve nada. */
export type Valor = bigint | number | boolean | string | null | ValorEstructura | ValorClausura | ValorNativo;

export const MENOR_ENT = -(2n ** 63n);
export const MAYOR_ENT = 2n ** 63n - 1n;

/** `texto(x)` de un `Num`: las cifras más cortas que vuelven al mismo número, como las escribe ECMAScript. */
export function escribirNum(valor: number): string {
  if (Number.isNaN(valor)) return 'nan';
  if (!Number.isFinite(valor)) return valor > 0 ? 'inf' : '-inf';
  return String(valor);
}

/** Lo más largo que se enseña de un valor. De ahí en adelante van puntos suspensivos. */
const LETRAS_A_LA_VISTA = 200;

/**
 * Un valor como se enseña en un instrumento. Los textos van entre comillas y un `Num` lleva siempre punto. El
 * que es muy largo sale cortado.
 */
export function mostrarValor(valor: Valor): string {
  const escrito = escribirHasta(valor, LETRAS_A_LA_VISTA);
  if (escrito.length <= LETRAS_A_LA_VISTA) return escrito;
  // Se quita una letra entera, aunque ocupe dos lugares, para que quepan los puntos.
  return `${Array.from(escrito.slice(0, LETRAS_A_LA_VISTA)).slice(0, -1).join('')}…`;
}

/**
 * Escribe un valor y lo deja a medias en cuanto pasa de `tope` letras. Una estructura puede llevar dentro la
 * misma muchas veces: en la memoria está una sola, y su texto se duplica en cada nivel. Escribirlo entero para
 * cortarlo después puede tardar minutos.
 */
function escribirHasta(valor: Valor, tope: number): string {
  if (valor === null) return 'nada';
  if (typeof valor === 'bigint') return valor.toString();
  if (typeof valor === 'boolean') return valor ? 'cierto' : 'falso';
  if (typeof valor === 'string') return escribirTexto(valor.slice(0, tope));
  if (typeof valor === 'number') {
    const escrito = Object.is(valor, -0) ? '-0' : escribirNum(valor);
    return /^-?\d+$/u.test(escrito) ? `${escrito}.0` : escrito;
  }
  if (valor.clase !== 'estructura') return valor.nombre === '' ? 'fn' : `fn ${valor.nombre}`;
  let escrito = `${valor.nombre} { `;
  for (const [lugar, campo] of valor.campos.entries()) {
    if (escrito.length > tope) return escrito;
    escrito += `${lugar === 0 ? '' : ', '}${escribirHasta(campo, Math.max(0, tope - escrito.length))}`;
  }
  return `${escrito} }`;
}

/** Si dos valores son el mismo, bit a bit: distingue `0.0` de `-0.0` y `nan` es igual a `nan`. */
export function mismoValor(a: Valor, b: Valor): boolean {
  if (a === null || b === null || typeof a !== 'object' || typeof b !== 'object') return Object.is(a, b);
  if (a.clase !== 'estructura' || b.clase !== 'estructura')
    return a.clase === b.clase && a.nombre === b.nombre;
  return (
    a.numero === b.numero &&
    a.campos.length === b.campos.length &&
    a.campos.every((campo, i) => mismoValor(campo, b.campos[i] ?? null))
  );
}
