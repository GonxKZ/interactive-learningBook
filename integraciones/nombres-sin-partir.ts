/**
 * Envuelve los nombres con guion de los capítulos, como «x86-64», para que no queden partidos entre dos líneas. Es la
 * pareja de `cifrasSinPartir`, y va también detrás de `rehypeHeadingIds`. No entra en el código, que ya no se parte por
 * los guiones o se desplaza de lado, ni en los dibujos, donde un `span` no se vería.
 */
import type { ElementContent, Root } from 'hast';
// Sus tipos añaden al árbol los nodos propios de MDX, como los componentes.
import type {} from 'remark-mdx';
import { SKIP, visit } from 'unist-util-visit';
import { separarNombres } from '#dominio/texto/nombres.ts';

const TAL_COMO_ES = new Set(['code', 'pre', 'script', 'style', 'svg', 'math', 'title', 'option', 'textarea']);

export function nombresSinPartir(): (arbol: Root) => void {
  return (arbol) => {
    visit(arbol, (nodo, lugar, padre) => {
      if (nodo.type === 'element' && TAL_COMO_ES.has(nodo.tagName)) return SKIP;
      if (nodo.type !== 'text' || padre === undefined || lugar === undefined) return undefined;
      const trozos = separarNombres(nodo.value);
      if (!trozos.some(({ deUnaPieza }) => deUnaPieza)) return undefined;
      const nuevos = trozos.map(({ texto, deUnaPieza }): ElementContent => {
        const letras: ElementContent = { type: 'text', value: texto };
        if (!deUnaPieza) return letras;
        return {
          type: 'element',
          tagName: 'span',
          properties: { className: ['sin-partir'] },
          children: [letras],
        };
      });
      padre.children.splice(lugar, 1, ...nuevos);
      return [SKIP, lugar + nuevos.length];
    });
  };
}
