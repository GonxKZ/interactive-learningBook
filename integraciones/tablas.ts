/**
 * Al construir, apunta en cada tabla lo que hace falta para verla en un teléfono: si cabe tal cual y, en cada
 * celda, de qué columna es. Va antes que el paso de los renglones, que cambia cómo se escribe el código.
 */
import type { Element, ElementContent, Root } from 'hast';
import type {} from 'remark-mdx';
import { visit } from 'unist-util-visit';
import { enEstrecho, esAncha, loMasLargo } from '#dominio/texto/tablas.ts';
import type { TrozoDeCelda } from '#dominio/texto/tablas.ts';

const hijas = (de: Element, ...etiquetas: readonly string[]): readonly Element[] =>
  de.children.filter((hijo): hijo is Element => hijo.type === 'element' && etiquetas.includes(hijo.tagName));

function trozos(nodo: ElementContent, codigo = false): readonly TrozoDeCelda[] {
  if (nodo.type === 'text') return [{ codigo, texto: nodo.value }];
  if (!('children' in nodo)) return [];
  const esCodigo = codigo || (nodo.type === 'element' && nodo.tagName === 'code');
  return nodo.children.flatMap((hijo) => trozos(hijo, esCodigo));
}

const enTexto = (celda: Element): string =>
  trozos(celda)
    .map(({ texto }) => texto)
    .join('')
    .replace(/\s+/gu, ' ')
    .trim();

function apuntar(tabla: Element): void {
  const [cabecera] = hijas(tabla, 'thead').flatMap((parte) => hijas(parte, 'tr'));
  if (cabecera === undefined) return;
  const nombres = hijas(cabecera, 'th', 'td').map(enTexto);
  // Sin el nombre de una columna, en la ficha no se sabría qué dice esa celda. La primera es el título.
  if (nombres.slice(1).includes('')) return;
  const filas = hijas(tabla, 'tbody')
    .flatMap((parte) => hijas(parte, 'tr'))
    .map((fila) => hijas(fila, 'th', 'td'));
  const anchos = nombres.map((nombre, columna) =>
    Math.max(
      loMasLargo([{ codigo: false, texto: nombre }]),
      ...filas.map((fila) => loMasLargo((fila[columna]?.children ?? []).flatMap((hijo) => trozos(hijo)))),
    ),
  );
  tabla.properties['dataEstrecha'] = enEstrecho(anchos);
  if (esAncha(anchos)) tabla.properties['dataAncha'] = '';
  for (const fila of filas)
    fila.forEach((celda, columna) => {
      if (columna > 0) celda.properties['dataColumna'] = nombres[columna] ?? '';
    });
}

export function tablasEstrechas() {
  return (arbol: Root): void => {
    visit(arbol, 'element', (nodo) => {
      if (nodo.tagName === 'table') apuntar(nodo);
    });
  };
}
