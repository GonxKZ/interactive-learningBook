/**
 * Un párrafo que sigue detrás de una lámina. La lámina ocupa un pliego entero, y el texto llena hasta la última línea la
 * página de antes: si el párrafo que toca no cabe, se parte por donde acaba la página y continúa al otro lado.
 */

interface Corte {
  readonly primera: HTMLElement;
  /** Cada etiqueta que se ha partido, de fuera adentro, y su continuación. */
  readonly parejas: readonly (readonly [original: Element, continuacion: Element])[];
}

const cortes = new WeakMap<Element, Corte>();
const segundas = new WeakMap<Element, HTMLElement>();

export const segundaMitadDe = (parrafo: Element): HTMLElement | null => segundas.get(parrafo) ?? null;
export const primeraMitadDe = (parrafo: Element): HTMLElement | null => cortes.get(parrafo)?.primera ?? null;

/** Una llamada a nota, o una palabra que se puede tocar, no se parte: pasa entera a la página siguiente. */
const seParte = (etiqueta: Element): boolean =>
  !etiqueta.matches('.ed-f, button') &&
  Object.keys(etiqueta instanceof HTMLElement ? etiqueta.dataset : {}).length === 0;

/** Las etiquetas que envuelven un texto, de fuera adentro, sin contar el párrafo. */
function envoltorios(texto: Node, parrafo: Element): readonly Element[] {
  const suyos: Element[] = [];
  for (let uno = texto.parentElement; uno !== null && uno !== parrafo; uno = uno.parentElement)
    suyos.unshift(uno);
  return suyos;
}

/** El primer sitio del párrafo que cae detrás de una página, al principio de una palabra. */
function dondeAcaba(parrafo: Element, pasa: (letra: Range) => boolean): Range | null {
  const letras: (readonly [nodo: Text, lugar: number])[] = [];
  const textos = document.createTreeWalker(parrafo, NodeFilter.SHOW_TEXT);
  while (textos.nextNode() !== null) {
    const nodo = textos.currentNode;
    if (nodo instanceof Text) for (let i = 0; i < nodo.length; i += 1) letras.push([nodo, i]);
  }
  const letra = document.createRange();
  const estaDetras = (cual: number): boolean => {
    const [nodo, lugar] = letras[cual] ?? [];
    if (nodo === undefined || lugar === undefined) return true;
    letra.setStart(nodo, lugar);
    letra.setEnd(nodo, lugar + 1);
    return pasa(letra);
  };
  let [antes, detras] = [0, letras.length];
  while (antes < detras) {
    const medio = Math.floor((antes + detras) / 2);
    if (estaDetras(medio)) detras = medio;
    else antes = medio + 1;
  }
  // Una palabra partida con un guion pasa entera: al separar los dos trozos, el guion se perdería.
  const esBlanco = (cual: number): boolean => {
    const [nodo, lugar] = letras[cual] ?? [];
    return nodo !== undefined && lugar !== undefined && /\s/u.test(nodo.data.charAt(lugar));
  };
  while (antes > 0 && !esBlanco(antes - 1)) antes -= 1;
  const [nodo, lugar] = letras[antes] ?? [];
  if (antes === 0 || nodo === undefined || lugar === undefined) return null;
  const corte = document.createRange();
  corte.setStart(nodo, lugar);
  const entera = envoltorios(nodo, parrafo).find((etiqueta) => !seParte(etiqueta));
  if (entera !== undefined) corte.setStartBefore(entera);
  corte.setEnd(parrafo, parrafo.childNodes.length);
  return corte;
}

/** Parte un párrafo por la primera línea que `pasa` de la página. Devuelve su segunda mitad, que aún no está puesta. */
export function partirParrafo(parrafo: HTMLElement, pasa: (letra: Range) => boolean): HTMLElement | null {
  const corte = dondeAcaba(parrafo, pasa);
  if (corte === null) return null;
  const partidas = corte.startContainer instanceof Text ? envoltorios(corte.startContainer, parrafo) : [];
  const segunda = parrafo.cloneNode(false);
  if (!(segunda instanceof HTMLElement)) return null;
  segunda.removeAttribute('id');
  segunda.append(corte.extractContents());
  let continuacion: Element = segunda;
  const parejas = partidas.flatMap((original): Corte['parejas'] => {
    const suya = continuacion.firstElementChild;
    if (suya === null) return [];
    suya.removeAttribute('id');
    continuacion = suya;
    return [[original, suya]];
  });
  parrafo.dataset['partido'] = '';
  segunda.dataset['sigue'] = '';
  cortes.set(segunda, { primera: parrafo, parejas });
  segundas.set(parrafo, segunda);
  return segunda;
}

/** Deja un párrafo como lo escribió el autor. Los textos se quedan como estén: de ellos cuelga por dónde se lee. */
export function juntarParrafo(segunda: HTMLElement): void {
  const corte = cortes.get(segunda);
  if (corte === undefined) return;
  for (const [original, continuacion] of [...corte.parejas].reverse()) {
    original.append(...continuacion.childNodes);
    continuacion.remove();
  }
  corte.primera.append(...segunda.childNodes);
  delete corte.primera.dataset['partido'];
  segundas.delete(corte.primera);
  segunda.remove();
}

export function juntarParrafos(paginas: HTMLElement): void {
  for (const segunda of paginas.querySelectorAll<HTMLElement>(':scope > [data-sigue]'))
    juntarParrafo(segunda);
}
