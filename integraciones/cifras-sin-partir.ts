/**
 * Pega cada número a su unidad en el texto de los capítulos, para que «20 %» no quede partido entre dos
 * líneas. No entra en el código ni en las salidas de los programas, que se copian tal como son.
 *
 * Va detrás de `rehypeHeadingIds`: la dirección de un apartado sale de su título, y con otro espacio
 * dentro cambiaría.
 */
import type { Root } from 'hast';
// Sus tipos añaden al árbol los nodos propios de MDX, como los componentes.
import type {} from 'remark-mdx';
import { SKIP, visit } from 'unist-util-visit';
import { sinPartirCifras } from '#dominio/texto/cifras.ts';

const TAL_COMO_ES = new Set(['code', 'pre', 'script', 'style']);

export function cifrasSinPartir(): (arbol: Root) => void {
  return (arbol) => {
    visit(arbol, (nodo) => {
      if (nodo.type === 'element' && TAL_COMO_ES.has(nodo.tagName)) return SKIP;
      if (nodo.type === 'text') nodo.value = sinPartirCifras(nodo.value);
      return undefined;
    });
  };
}
