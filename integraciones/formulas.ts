/**
 * Dibuja con KaTeX, al construir, las fórmulas que se escriben en el texto entre dólares.
 *
 * Una fórmula mal escrita detiene la construcción y dice dónde está: el complemento habitual la habría
 * publicado en rojo. El capítulo que lleva fórmulas, y solo ese, carga la hoja de estilos de KaTeX. Sin
 * ella el navegador enseñaría la fórmula dos veces, porque KaTeX escribe una versión para verla y otra
 * para los lectores de pantalla.
 */
import type { Element, Root, RootContent } from 'hast';
import { fromHtmlIsomorphic } from 'hast-util-from-html-isomorphic';
import katex from 'katex';
// Sus tipos añaden al árbol los nodos propios de MDX, como las importaciones.
import type {} from 'remark-mdx';
import { SKIP, visit } from 'unist-util-visit';
import type { VFile } from 'vfile';

const ESTILOS = '#ui/estilo/formulas.css';

/** `import '#ui/estilo/formulas.css'`, tal como lo entiende MDX. */
const IMPORTAR_ESTILOS: RootContent = {
  type: 'mdxjsEsm',
  value: `import '${ESTILOS}';`,
  data: {
    estree: {
      type: 'Program',
      sourceType: 'module',
      body: [
        {
          type: 'ImportDeclaration',
          specifiers: [],
          attributes: [],
          source: { type: 'Literal', value: ESTILOS, raw: `'${ESTILOS}'` },
        },
      ],
    },
  },
};

interface Formula {
  readonly tex: string;
  readonly enBloque: boolean;
}

/** `$…$` llega como `<code class="language-math">`; `$$…$$`, igual y dentro de un `<pre>`. */
function formulaDe(elemento: Element): Formula | null {
  const [primero] = elemento.children;
  const enBloque = elemento.tagName === 'pre' && primero?.type === 'element';
  const codigo = enBloque ? primero : elemento;
  const { className } = codigo.properties;
  if (codigo.tagName !== 'code' || !Array.isArray(className) || !className.includes('language-math')) {
    return null;
  }
  const tex = codigo.children.map((hijo) => (hijo.type === 'text' ? hijo.value : '')).join('');
  return { tex, enBloque };
}

function dibujar({ tex, enBloque }: Formula, elemento: Element, archivo: VFile): string {
  try {
    return katex.renderToString(tex, { displayMode: enBloque, throwOnError: true, strict: 'error' });
  } catch (error) {
    const motivo = error instanceof Error ? error.message : String(error);
    return archivo.fail(`La fórmula «${tex.trim()}» no se puede dibujar: ${motivo}`, {
      place: elemento.position,
      source: 'estratos',
      ruleId: 'formula',
    });
  }
}

export function formulas(): (arbol: Root, archivo: VFile) => void {
  return (arbol, archivo) => {
    const dibujadas: Formula[] = [];
    visit(arbol, 'element', (elemento, indice, padre) => {
      const formula = formulaDe(elemento);
      if (formula === null || padre === undefined || indice === undefined) return undefined;
      dibujadas.push(formula);
      const html = fromHtmlIsomorphic(dibujar(formula, elemento, archivo), { fragment: true });
      const dibujo = html.children.filter((nodo) => nodo.type === 'element');
      padre.children.splice(indice, 1, ...dibujo);
      return [SKIP, indice + dibujo.length];
    });
    if (dibujadas.length > 0) arbol.children.unshift(IMPORTAR_ESTILOS);
  };
}
