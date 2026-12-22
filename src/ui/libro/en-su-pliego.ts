/**
 * Lleva cada lámina al principio de un pliego, como en un libro: el texto que la rodea sigue corriendo y llena las
 * páginas de antes. Va detrás del último bloque que cabe en una página derecha, a partir de donde la puso el autor.
 */
import { medirBloques } from '../armazon/calco.ts';

/** Donde la puso el autor. Al cambiar el tamaño de la ventana se vuelve a buscar sitio desde ahí. */
const origenes = new WeakMap<HTMLElement, Comment>();

const vieneDespues = (origen: Node, bloque: Node): boolean =>
  (origen.compareDocumentPosition(bloque) & Node.DOCUMENT_POSITION_FOLLOWING) !== 0;

export function ponerEnSuPliego(paginas: HTMLElement, ancho: number, hojas: number): void {
  for (const lamina of paginas.querySelectorAll<HTMLElement>(':scope > .levantable')) {
    const otraMitad = lamina.nextElementSibling;
    if (!(otraMitad instanceof HTMLElement) || !otraMitad.matches('.otra-mitad')) continue;
    let origen = origenes.get(lamina);
    if (origen === undefined) {
      origen = document.createComment('lámina');
      lamina.before(origen);
      origenes.set(lamina, origen);
    }
    // Sin ella, para ver dónde caería el texto.
    for (const suyo of [lamina, otraMitad]) suyo.style.display = 'none';
    const bloques = medirBloques(paginas, ancho);
    for (const suyo of [lamina, otraMitad]) suyo.style.removeProperty('display');

    const siguiente = bloques.findIndex(({ elemento }) => vieneDespues(origen, elemento));
    const desde = siguiente === -1 ? bloques.length : siguiente;
    const sitio = bloques.find(({ hasta }, i) => {
      const detras = bloques[i + 1];
      return i >= desde - 1 && hasta % hojas === 0 && (detras === undefined || detras.hasta > hasta);
    });
    const elemento = (sitio ?? bloques.at(-1))?.elemento;
    if (elemento !== undefined && lamina.previousElementSibling !== elemento)
      elemento.after(lamina, otraMitad);
  }
}
