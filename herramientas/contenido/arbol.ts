/**
 * El árbol de un capítulo tal como lo dibuja su página: con el mismo procesador de MDX y los mismos complementos, pero
 * sin compilarlo. Depende solo del texto y de este programa, así que se puede recordar (`memoria.ts`).
 */
import { unified } from '@astrojs/markdown-remark';
import type { Root } from 'hast';
import remarkFrontmatter from 'remark-frontmatter';
// Sus tipos añaden al árbol los componentes de MDX.
import type {} from 'remark-mdx';
import { MARKDOWN } from '../../integraciones/markdown.ts';

/** Lo que ha detenido a un complemento, como una fórmula mal escrita. */
export interface Tropiezo {
  readonly linea: number | null;
  readonly motivo: string;
  /** Lo encontró un complemento al leer el capítulo. Si no, se ha caído el programa: falta memoria, falta un archivo. */
  readonly delTexto: boolean;
}

export interface ArbolDeCapitulo {
  readonly arbol: Root;
  /** Si lo hay, el árbol se queda como estaba en ese momento. */
  readonly tropiezo: Tropiezo | null;
}

export type Arbolador = (archivo: string, fuente: string) => Promise<ArbolDeCapitulo>;

function tropiezoDe(fallo: unknown): Tropiezo | null {
  if (typeof fallo !== 'object' || fallo === null) return null;
  return {
    linea: 'line' in fallo && typeof fallo.line === 'number' ? fallo.line : null,
    motivo: String('reason' in fallo ? fallo.reason : fallo),
    delTexto: 'reason' in fallo,
  };
}

/** Prepara el procesador una vez. Va de capítulo en capítulo: hay que esperar a uno para pedir el siguiente. */
export async function abrirArbolador(): Promise<Arbolador> {
  const arboles: Root[] = [];
  const guardarlo = () => (entero: Root) => {
    arboles.push(entero);
  };
  const llevarselo = () => (entero: Root) => {
    arboles.push({ type: 'root', children: entero.children });
    entero.children = [];
  };
  const procesador = await unified({
    ...MARKDOWN,
    remarkPlugins: [remarkFrontmatter, ...MARKDOWN.remarkPlugins],
    rehypePlugins: [guardarlo, ...MARKDOWN.rehypePlugins, llevarselo],
  }).createMdxRenderer?.({ syntaxHighlight: false }, { optimize: false });
  return async (archivo, fuente) => {
    let fallo: unknown = null;
    try {
      await procesador?.process(fuente, archivo, {});
    } catch (error) {
      fallo = error;
    }
    // Sin árbol no hay nada que revisar, y callarlo daría por bueno el capítulo.
    const arbol = arboles.splice(0).at(-1);
    if (arbol === undefined) throw new Error(`No se ha podido analizar ${archivo}`, { cause: fallo });
    return { arbol, tropiezo: tropiezoDe(fallo) };
  };
}
