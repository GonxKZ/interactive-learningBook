import { readFileSync } from 'node:fs';
import type { Nodo } from './arbol.ts';
import { expresion } from './expresiones.ts';
import { Lector } from './lector.ts';
import { bloque, programa } from './sentencias.ts';

const bien = <T>(l: Lector, leido: T): T => {
  const [primero] = l.errores;
  if (primero !== undefined) throw primero;
  return leido;
};
export function leeExpresion(texto: string): Nodo {
  const l = new Lector(texto);
  return bien(l, expresion(l));
}
/** Sentencias sueltas, o las de `principal` si es un archivo `.l`. */
export function leeSentencias(que: string): Nodo[] {
  if (!que.endsWith('.l')) {
    const l = new Lector(`{ ${que} }`);
    return bien(l, bloque(l)).hijos;
  }
  const l = new Lector(readFileSync(que, 'utf8'));
  const todas = bien(l, programa(l));
  const principal = todas.find(({ texto }) => texto === 'principal');
  return principal?.hijos.at(-1)?.hijos ?? [];
}
