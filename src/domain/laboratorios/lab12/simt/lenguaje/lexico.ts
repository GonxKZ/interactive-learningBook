/** Parte el texto de un kernel en palabras, números y signos, cada uno con su sitio. */
import type { ErrorDeKernel, Lugar } from './arbol.ts';

export interface Pieza {
  readonly clase: 'palabra' | 'numero' | 'signo' | 'fin';
  readonly texto: string;
  readonly lugar: Lugar;
}

export type Lexico =
  | { readonly ok: true; readonly piezas: readonly Pieza[] }
  | { readonly ok: false; readonly error: ErrorDeKernel };

const PIEZA =
  /(?<blanco>\s+|\/\/[^\n]*|\/\*[\s\S]*?\*\/)|(?<palabra>[A-Za-z_]\w*(?:\s*\.\s*[xyz]\b)?)|(?<numero>0[xX][\dA-Fa-f]+|\d+)|(?<signo><<=|>>=|\+\+|--|&&|\|\||<<|>>|[-+*/%&|^<>=!]=|[-+*/%&|^<>=!~?:;,(){}[\]])/uy;

/** El signo entre acentos graves, salvo que sea él mismo uno. */
const nombrarSigno = (texto: string, desde: number): string => {
  const signo = String.fromCodePoint(texto.codePointAt(desde) ?? 0);
  return signo === '`' ? 'El acento grave' : `El signo \`${signo}\``;
};

const MAYOR_ENTERO = 2_147_483_647;

export function partir(texto: string): Lexico {
  const piezas: Pieza[] = [];
  let linea = 1;
  let desde = 0;
  const fallar = (mensaje: string): Lexico => ({ ok: false, error: { linea, mensaje } });
  while (desde < texto.length) {
    PIEZA.lastIndex = desde;
    const grupos = PIEZA.exec(texto)?.groups;
    if (grupos === undefined) return fallar(`${nombrarSigno(texto, desde)} no es de este lenguaje.`);
    const hasta = PIEZA.lastIndex;
    const suyo = texto.slice(desde, hasta);
    const lugar: Lugar = { linea, desde, hasta };
    if (grupos['palabra'] !== undefined) {
      piezas.push({ clase: 'palabra', texto: suyo.replaceAll(/\s/gu, ''), lugar });
    } else if (grupos['numero'] !== undefined) {
      if (/^\w/u.test(texto.slice(hasta))) return fallar(`\`${suyo}\` no es un número entero.`);
      if (Number(suyo) > MAYOR_ENTERO) return fallar(`El número ${suyo} no cabe en un \`int\`.`);
      piezas.push({ clase: 'numero', texto: suyo, lugar });
    } else if (grupos['signo'] !== undefined) piezas.push({ clase: 'signo', texto: suyo, lugar });
    linea += suyo.split('\n').length - 1;
    desde = hasta;
  }
  piezas.push({ clase: 'fin', texto: '', lugar: { linea, desde, hasta: desde } });
  return { ok: true, piezas };
}
