/**
 * Marca, al construir, por dónde puede partirse cada palabra larga de los párrafos, las listas y las tablas.
 * Las marcas no se ven ni se oyen, y `libro.ts` las quita de lo que se copia.
 */
import type { Root } from 'hast';
import { SKIP, visit } from 'unist-util-visit';
import { conGuionesBlandos } from '#dominio/texto/silabas.ts';

const CON_TEXTO = new Set(['p', 'li', 'td', 'th', 'dd', 'blockquote']);
/** Aquí las letras son un dato, no texto que se componga. */
const INTOCABLES = new Set(['code', 'pre', 'kbd', 'samp', 'svg', 'math', 'script', 'style']);

export function silabas() {
  return (arbol: Root): void => {
    visit(arbol, 'element', (bloque) => {
      if (INTOCABLES.has(bloque.tagName)) return SKIP;
      if (!CON_TEXTO.has(bloque.tagName)) return undefined;
      visit(bloque, (nodo) => {
        if (nodo.type === 'element') {
          const { lang } = nodo.properties;
          return INTOCABLES.has(nodo.tagName) || (lang !== undefined && lang !== 'es') ? SKIP : undefined;
        }
        if (nodo.type === 'text') nodo.value = conGuionesBlandos(nodo.value);
        return undefined;
      });
      return SKIP;
    });
  };
}
