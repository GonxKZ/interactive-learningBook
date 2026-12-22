/**
 * Al construir, evita tres cortes de renglón feos: una cifra separada de su unidad, un trozo corto de código
 * partido en dos y un nombre como «Cortex-M4» partido por el guion. El código y las fórmulas no se tocan. En
 * los títulos se hace todo por estilo: de su texto sale la dirección de cada apartado.
 */
import type { Element, ElementContent, Root } from 'hast';
// Sus tipos añaden al árbol los nodos propios de MDX, como `<Nota>`.
import type {} from 'remark-mdx';
import { SKIP, visit } from 'unist-util-visit';
import { bordesDe, separarEnTitular, separarNombres, unirCifras, vaEntero } from '#dominio/texto/uniones.ts';
import type { Trozo } from '#dominio/texto/uniones.ts';

const INTOCABLES = new Set(['code', 'pre', 'kbd', 'samp', 'svg', 'math', 'script', 'style']);
const TITULOS = new Set(['h1', 'h2', 'h3', 'h4', 'h5', 'h6']);

/** Donde hay frases. Un enlace no: subraya lo que lleva dentro, y dejaría de hacerlo en una caja aparte. */
const CON_FRASES = new Set(['p', 'li', 'td', 'th', 'dd', 'em', 'strong', 'blockquote']);
const COMPONENTES_ENLACE = new Set<string | null>(['T', 'C', 'F', 'Define']);

/** El texto de un `<code>` corto, o `null` si es otra cosa. Las fórmulas llegan aquí como código. */
function codigoCorto(nodo: ElementContent | undefined): Element | null {
  if (nodo?.type !== 'element' || nodo.tagName !== 'code' || nodo.properties['className'] !== undefined)
    return null;
  const [dentro, mas] = nodo.children;
  return dentro?.type === 'text' && mas === undefined && vaEntero(dentro.value) ? nodo : null;
}

/** Mete cada código corto, con su puntuación, en un `<span class="entero">`. */
function juntar(hijos: readonly ElementContent[]): ElementContent[] {
  const salen: ElementContent[] = [];
  let pendiente = '';
  hijos.forEach((hijo, lugar) => {
    const codigo = codigoCorto(hijo);
    if (codigo !== null) {
      const sigue = hijos[lugar + 1];
      const cierre = sigue?.type === 'text' ? bordesDe(sigue.value).cierre : '';
      const texto = (value: string): readonly ElementContent[] =>
        value === '' ? [] : [{ type: 'text', value }];
      salen.push({
        type: 'element',
        tagName: 'span',
        properties: { className: ['entero'] },
        children: [...texto(pendiente), codigo, ...texto(cierre)],
      });
      pendiente = '';
      return;
    }
    if (hijo.type !== 'text') {
      salen.push(hijo);
      return;
    }
    const { cierre, cuerpo, apertura } = bordesDe(hijo.value);
    const trasCodigo = codigoCorto(hijos[lugar - 1]) !== null;
    const anteCodigo = codigoCorto(hijos[lugar + 1]) !== null;
    pendiente = anteCodigo ? apertura : '';
    const value = (trasCodigo ? '' : cierre) + cuerpo + (anteCodigo ? '' : apertura);
    if (value !== '') salen.push({ ...hijo, value });
  });
  return salen;
}

const enSuCaja = ({ texto, junto }: Trozo): ElementContent =>
  junto
    ? {
        type: 'element',
        tagName: 'span',
        properties: { className: ['entero'] },
        children: [{ type: 'text', value: texto }],
      }
    : { type: 'text', value: texto };

/** Pone en su caja lo que va junto dentro de cada texto. */
function apartar(arbol: Root | Element, separar: (texto: string) => readonly Trozo[]): void {
  visit(arbol, (nodo, lugar, padre) => {
    if (
      nodo.type === 'element' &&
      nodo !== arbol &&
      (INTOCABLES.has(nodo.tagName) || TITULOS.has(nodo.tagName))
    )
      return SKIP;
    if (nodo.type !== 'text' || lugar === undefined || padre === undefined) return undefined;
    const trozos = separar(nodo.value);
    if (!trozos.some(({ junto }) => junto)) return undefined;
    padre.children.splice(lugar, 1, ...trozos.map(enSuCaja));
    return [SKIP, lugar + trozos.length];
  });
}

export function renglones() {
  return (arbol: Root): void => {
    visit(arbol, (nodo) => {
      if (nodo.type === 'element' && INTOCABLES.has(nodo.tagName)) return SKIP;
      if (nodo.type === 'element' && TITULOS.has(nodo.tagName)) {
        apartar(nodo, separarEnTitular);
        return SKIP;
      }
      if (nodo.type === 'text') nodo.value = unirCifras(nodo.value);
      if (nodo.type === 'element' && CON_FRASES.has(nodo.tagName)) nodo.children = juntar(nodo.children);
      if (
        (nodo.type === 'mdxJsxFlowElement' || nodo.type === 'mdxJsxTextElement') &&
        !COMPONENTES_ENLACE.has(nodo.name)
      )
        nodo.children = juntar(nodo.children);
      return undefined;
    });
    apartar(arbol, separarNombres);
  };
}
