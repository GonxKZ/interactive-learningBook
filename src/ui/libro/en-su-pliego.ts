/**
 * Lleva cada lámina al principio de un pliego, como en un libro: el texto que la rodea sigue corriendo y llena las
 * páginas de antes. Va detrás del último bloque que cabe en una página derecha, a partir de donde la puso el autor, y si
 * lo que sigue es un párrafo, lo parte para que la página acabe en su última línea.
 */
import { medirBloques } from '../armazon/calco.ts';
import type { Bloque } from '../armazon/calco.ts';
import { juntarParrafos, partirParrafo } from './partir.ts';

/** Donde la puso el autor. Al cambiar el tamaño de la ventana se vuelve a buscar sitio desde ahí. */
const origenes = new WeakMap<HTMLElement, Comment>();

const vieneDespues = (origen: Node, bloque: Node): boolean =>
  (origen.compareDocumentPosition(bloque) & Node.DOCUMENT_POSITION_FOLLOWING) !== 0;

const esTitulo = ({ tagName }: Element): boolean => /^H[1-6]$/u.test(tagName);

/** Viene detrás, aunque no siempre pegada: Astro escribe entre las dos el guion de la lámina. */
function suOtraMitad(lamina: HTMLElement): HTMLElement | null {
  for (let uno = lamina.nextElementSibling; uno !== null; uno = uno.nextElementSibling)
    if (uno instanceof HTMLElement && uno.matches('.otra-mitad')) return uno;
  return null;
}

/** La página en la que cae una letra, contada desde 1. */
function paginaDe(letra: Range, paginas: HTMLElement, ancho: number): number {
  const { left } = letra.getBoundingClientRect();
  return Math.floor((left - paginas.getBoundingClientRect().left + paginas.scrollLeft) / ancho) + 1;
}

/** Lo último que se lee antes de la lámina: un bloque entero o la primera mitad del párrafo que no cabe. */
function hastaDonde(
  bloques: readonly Bloque[],
  desde: number,
  hojas: number,
): { readonly bloque: Bloque; readonly sigue?: Bloque } | null {
  for (const [i, bloque] of bloques.entries()) {
    const { elemento, hasta } = bloque;
    if (i < desde - 1 || hasta % hojas !== 0 || esTitulo(elemento)) continue;
    const [detras, otro] = [bloques[i + 1], bloques[i + 2]];
    // El último que cabe en la página. Si detrás solo cabe un título, se va con lo que titula.
    const ultimo = detras !== undefined && esTitulo(detras.elemento) ? otro : detras;
    if (ultimo !== undefined && ultimo.hasta <= hasta) continue;
    return detras?.elemento.tagName === 'P' && detras.desde === hasta
      ? { bloque, sigue: detras }
      : { bloque };
  }
  return null;
}

export function ponerEnSuPliego(paginas: HTMLElement, ancho: number, hojas: number): void {
  juntarParrafos(paginas);
  for (const lamina of paginas.querySelectorAll<HTMLElement>(':scope > .levantable')) {
    const otraMitad = suOtraMitad(lamina);
    if (otraMitad === null) continue;
    let origen = origenes.get(lamina);
    if (origen === undefined) {
      origen = document.createComment('lámina');
      lamina.before(origen);
      origenes.set(lamina, origen);
    }
    // Sin ella, para ver dónde caería el texto.
    for (const suyo of [lamina, otraMitad]) suyo.style.display = 'none';
    const bloques = medirBloques(paginas, ancho);
    const siguiente = bloques.findIndex(({ elemento }) => vieneDespues(origen, elemento));
    const sitio = hastaDonde(bloques, siguiente === -1 ? bloques.length : siguiente, hojas);
    const parrafo = sitio?.sigue?.elemento;
    const segunda =
      sitio === null || parrafo === undefined
        ? null
        : partirParrafo(parrafo, (letra) => paginaDe(letra, paginas, ancho) > sitio.bloque.hasta);
    for (const suyo of [lamina, otraMitad]) suyo.style.removeProperty('display');

    if (parrafo !== undefined && segunda !== null) {
      parrafo.after(lamina, otraMitad, segunda);
      continue;
    }
    const elemento = (sitio?.bloque ?? bloques.at(-1))?.elemento;
    if (elemento !== undefined && lamina.previousElementSibling !== elemento)
      elemento.after(lamina, otraMitad);
  }
}
