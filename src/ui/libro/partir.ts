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

/** Las etiquetas que quedan abiertas en un sitio, un texto o una de ellas, de fuera adentro y sin contar el párrafo. */
function envoltorios(sitio: Node, parrafo: Element): readonly Element[] {
  const suyos: Element[] = [];
  let uno = sitio instanceof Element ? sitio : sitio.parentElement;
  for (; uno !== null && uno !== parrafo; uno = uno.parentElement) suyos.unshift(uno);
  return suyos;
}

/** Si delante de un sitio no hay nada escrito, desde el principio de una etiqueta. */
function nadaDelante(etiqueta: Element, sitio: Range): boolean {
  const delante = document.createRange();
  delante.setStart(etiqueta, 0);
  delante.setEnd(sitio.startContainer, sitio.startOffset);
  return delante.toString().trim() === '';
}

type Letra = readonly [nodo: Text, lugar: number];

/** Un espacio por el que se puede pasar de renglón. El de «64 MiB» es duro. */
const HUECO = /[^\S\u00A0\u202F]/u;

/**
 * Lo escrito en un párrafo, letra a letra. Lo que una nota dice en voz alta no cuenta: no ocupa sitio en el renglón, y el
 * navegador lo pone a la derecha, a veces en otra página.
 */
function letrasDe(parrafo: Element): readonly Letra[] {
  const letras: Letra[] = [];
  const textos = document.createTreeWalker(
    parrafo,
    NodeFilter.SHOW_ELEMENT | NodeFilter.SHOW_TEXT,
    (nodo) => {
      if (!(nodo instanceof Element)) return NodeFilter.FILTER_ACCEPT;
      const { display, position } = getComputedStyle(nodo);
      return display === 'none' || position === 'absolute'
        ? NodeFilter.FILTER_REJECT
        : NodeFilter.FILTER_SKIP;
    },
  );
  while (textos.nextNode() !== null) {
    const nodo = textos.currentNode;
    if (nodo instanceof Text) for (let i = 0; i < nodo.length; i += 1) letras.push([nodo, i]);
  }
  return letras;
}

/** El primer sitio del párrafo que cae detrás de una página, al principio de una palabra. */
function dondeAcaba(parrafo: Element, pasa: (letra: Range) => boolean): Range | null {
  const letras = letrasDe(parrafo);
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
  if (antes === letras.length) return null;
  const esHueco = (cual: number): boolean => {
    const [nodo, lugar] = letras[cual] ?? [];
    return nodo !== undefined && lugar !== undefined && HUECO.test(nodo.data.charAt(lugar));
  };
  // Una palabra partida con un guion pasa entera: al separar los dos trozos, el guion se perdería. Y con lo que no se parte
  // pasa lo que tiene pegado delante, que es la palabra de una nota o el signo que abre unas comillas.
  let indivisa: Element | undefined;
  for (let hasta = letras.length; antes < hasta;) {
    hasta = antes;
    while (antes > 0 && !esHueco(antes - 1)) antes -= 1;
    const [suyo] = letras[antes] ?? [];
    if (suyo === undefined) return null;
    const entera = envoltorios(suyo, parrafo).find((etiqueta) => !seParte(etiqueta));
    if (entera !== undefined) antes = letras.findIndex(([nodo]) => entera.contains(nodo));
    indivisa = entera;
  }
  const [nodo, lugar] = letras[antes] ?? [];
  if (antes === 0 || nodo === undefined || lugar === undefined) return null;
  const corte = document.createRange();
  corte.setStart(nodo, lugar);
  if (indivisa !== undefined) corte.setStartBefore(indivisa);
  // Con el corte ya en su sitio, pasa entera la etiqueta que no tenga nada escrito delante. De un enlace quedaría aquí un
  // trozo sin letras, y el tabulador se pararía en él.
  const sinNada = envoltorios(corte.startContainer, parrafo).find((etiqueta) => nadaDelante(etiqueta, corte));
  if (sinNada !== undefined) corte.setStartBefore(sinNada);
  corte.setEnd(parrafo, parrafo.childNodes.length);
  return nadaDelante(parrafo, corte) ? null : corte;
}

/** Parte un párrafo por la primera línea que `pasa` de la página. Devuelve su segunda mitad, que aún no está puesta. */
export function partirParrafo(parrafo: HTMLElement, pasa: (letra: Range) => boolean): HTMLElement | null {
  const corte = dondeAcaba(parrafo, pasa);
  if (corte === null) return null;
  const partidas = envoltorios(corte.startContainer, parrafo);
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
