/**
 * El analizador de capítulos y los tipos de su árbol.
 *
 * Lee el MDX con las mismas extensiones de sintaxis que la construcción: MDX, fórmulas y cabecera. Los
 * tipos salen del propio analizador, así que siempre corresponden a la versión instalada.
 */
import remarkFrontmatter from 'remark-frontmatter';
import remarkMath from 'remark-math';
import remarkMdx from 'remark-mdx';
import remarkParse from 'remark-parse';
import { unified } from 'unified';

export const analizador = unified().use(remarkParse).use(remarkFrontmatter).use(remarkMdx).use(remarkMath);

export type Raiz = ReturnType<typeof analizador.parse>;
/** Cualquier nodo salvo la raíz. */
export type Nodo = Raiz['children'][number];
export type Titular = Extract<Nodo, { type: 'heading' }>;
/** Lo que puede ir dentro de un párrafo o de un titular. */
export type Frase = Titular['children'][number];
export type JsxDeBloque = Extract<Nodo, { type: 'mdxJsxFlowElement' }>;
export type AtributoJsx = JsxDeBloque['attributes'][number];
