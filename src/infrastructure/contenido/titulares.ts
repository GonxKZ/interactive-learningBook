/**
 * Los identificadores que Astro pone a los titulares de un capítulo.
 *
 * Astro los calcula con `rehypeHeadingIds` sobre el árbol HTML ya transformado. Aquí se construye ese
 * mismo árbol para los titulares, y solo para ellos, con las dos transformaciones previas que cambian el
 * resultado: SmartyPants convierte cada «--» suelto en una raya, que luego desaparece, y GFM numera las
 * llamadas a notas al pie. Después se le pasa a la misma función de Astro, de modo que las reglas de
 * GitHub para los guiones, las mayúsculas y los repetidos son las suyas y no una copia.
 *
 * La prueba de este módulo compara el resultado con el HTML que generó Astro para un capítulo hecho de
 * casos difíciles.
 */
import { rehypeHeadingIds } from '@astrojs/markdown-remark';
import { unified } from 'unified';
import { VFile } from 'vfile';
import type { Frase, Nodo, Raiz, Titular as TitularMd } from './mdast.ts';

const procesador = unified().use(rehypeHeadingIds);
type ArbolHtml = Parameters<typeof procesador.runSync>[0];
type NodoHtml = ArbolHtml['children'][number];
export type ElementoHtml = Extract<NodoHtml, { type: 'element' }>;
type HijoHtml = ElementoHtml['children'][number];

/** SmartyPants trata cada texto por separado y solo convierte dos guiones exactos. */
function conRayas(texto: string): string {
  return texto.replace(/(?<!-)--(?!-)/gu, '—');
}

/** Llamada a nota al pie, tal como la deja `marcarLlamadasANotas`. */
export function esNotaAlPie(nodo: Frase): boolean {
  return nodo.type === 'linkReference' && nodo.identifier.startsWith('^');
}

const LLAMADA = /\[\^([^\]\s]+)\]/gu;
const DEFINICION = /^\[\^([^\]\s]+)\]:/u;

/**
 * GFM convierte `[^nota]` en una llamada a nota al pie si el capítulo tiene una nota con esa etiqueta,
 * sin distinguir mayúsculas. Sin GFM, el analizador solo ve la llamada cuando el texto de la nota parece
 * la dirección de un enlace, como en `[^a]: Véase.`, y no cuando tiene espacios. Esto pone todas las
 * llamadas en la forma de referencia a enlace, con la etiqueta en minúsculas.
 */
export function marcarLlamadasANotas(arbol: Raiz): void {
  const etiquetas = new Set<string>();
  const anotar = (nodo: Raiz | Nodo): void => {
    if (nodo.type === 'definition' && nodo.identifier.startsWith('^'))
      etiquetas.add(nodo.identifier.slice(1));
    if (nodo.type === 'paragraph') {
      const [primero] = nodo.children;
      const etiqueta = primero?.type === 'text' ? DEFINICION.exec(primero.value)?.[1] : undefined;
      if (etiqueta !== undefined) etiquetas.add(etiqueta.toLowerCase());
    }
    if ('children' in nodo) for (const hijo of nodo.children) anotar(hijo);
  };
  anotar(arbol);
  if (etiquetas.size === 0) return;

  const dividir = (frases: readonly Frase[], esNota: boolean): Frase[] =>
    frases.flatMap((frase, posicion): Frase[] => {
      if (frase.type !== 'text') return [frase];
      const piezas: Frase[] = [];
      let desde = 0;
      for (const { 0: entera, 1: etiqueta = '', index: inicio } of frase.value.matchAll(LLAMADA)) {
        const identificador = `^${etiqueta.toLowerCase()}`;
        // La etiqueta con la que empieza una nota es su definición, no una llamada.
        const esDefinicion = esNota && posicion === 0 && inicio === 0 && frase.value[entera.length] === ':';
        if (!etiquetas.has(etiqueta.toLowerCase()) || esDefinicion) continue;
        if (inicio > desde) piezas.push({ type: 'text', value: frase.value.slice(desde, inicio) });
        piezas.push({
          type: 'linkReference',
          identifier: identificador,
          label: `^${etiqueta}`,
          referenceType: 'shortcut',
          children: [{ type: 'text', value: `^${etiqueta}` }],
        });
        desde = inicio + entera.length;
      }
      if (desde === 0) return [frase];
      if (desde < frase.value.length) piezas.push({ type: 'text', value: frase.value.slice(desde) });
      return piezas;
    });

  const recorrer = (nodo: Raiz | Nodo): void => {
    if (
      nodo.type === 'paragraph' ||
      nodo.type === 'heading' ||
      nodo.type === 'emphasis' ||
      nodo.type === 'strong' ||
      nodo.type === 'delete' ||
      nodo.type === 'link' ||
      nodo.type === 'mdxJsxTextElement'
    ) {
      nodo.children = dividir(nodo.children, nodo.type === 'paragraph');
    }
    if ('children' in nodo) for (const hijo of nodo.children) recorrer(hijo);
  };
  recorrer(arbol);
}

/** Numeración de GFM: cada nota recibe el orden en que se la llama por primera vez. */
export class NotasAlPie {
  readonly #orden: string[] = [];

  numero(identificador: string): number {
    const indice = this.#orden.indexOf(identificador);
    if (indice !== -1) return indice + 1;
    this.#orden.push(identificador);
    return this.#orden.length;
  }
}

function elemento(etiqueta: string, hijos: readonly HijoHtml[]): ElementoHtml {
  return { type: 'element', tagName: etiqueta, properties: {}, children: [...hijos] };
}

function aHtml(nodos: readonly Frase[], notas: NotasAlPie): HijoHtml[] {
  return nodos.flatMap((nodo): HijoHtml[] => {
    switch (nodo.type) {
      case 'text':
        return [{ type: 'text', value: conRayas(nodo.value) }];
      case 'inlineCode':
        return [elemento('code', [{ type: 'text', value: nodo.value }])];
      case 'inlineMath':
        return [elemento('span', [{ type: 'text', value: nodo.value }])];
      case 'break':
        return [elemento('br', []), { type: 'text', value: '\n' }];
      case 'image':
      case 'imageReference':
        return [elemento('img', [])];
      case 'mdxTextExpression':
        return [{ type: 'mdxTextExpression', value: nodo.value }];
      case 'mdxJsxTextElement':
        return [
          {
            type: 'mdxJsxTextElement',
            name: nodo.name,
            attributes: [],
            children: aHtml(nodo.children, notas),
          },
        ];
      case 'linkReference':
        if (esNotaAlPie(nodo)) {
          return [
            elemento('sup', [
              elemento('a', [{ type: 'text', value: String(notas.numero(nodo.identifier)) }]),
            ]),
          ];
        }
        return [elemento('a', aHtml(nodo.children, notas))];
      case 'emphasis':
      case 'strong':
      case 'delete':
      case 'link':
        return [elemento('span', aHtml(nodo.children, notas))];
      case 'footnoteReference':
      case 'html':
        // Sin GFM ni HTML crudo, que MDX no admite, no aparecen nunca.
        return [];
    }
  });
}

/** Un titular tal como lo ve Astro. Hay que prepararlo en su turno: las notas al pie se numeran en orden. */
export function prepararTitular(titular: TitularMd, notas: NotasAlPie): ElementoHtml {
  return elemento(`h${String(titular.depth)}`, aHtml(titular.children, notas));
}

/**
 * Identificador de cada titular preparado, en el orden del documento. Los de nivel 4 o más también
 * cuentan: Astro se los pone y gastan nombres, de modo que un «Ejemplo» de nivel 4 hace que el siguiente
 * se llame «ejemplo-1».
 */
export function identificadores(preparados: readonly ElementoHtml[]): readonly string[] {
  const copias = preparados.map((preparado): ElementoHtml => ({ ...preparado, properties: {} }));
  procesador.runSync({ type: 'root', children: copias }, new VFile({ path: 'capitulo.mdx' }));
  return copias.map(({ properties: { id } }) => (typeof id === 'string' ? id : ''));
}
