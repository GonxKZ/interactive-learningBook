/**
 * La copia de una página, para doblarla mientras se pasa. Lleva solo los bloques que se ven en ella, y se
 * compone con las mismas columnas que la original: cada línea cae en el mismo sitio.
 */

/** Un bloque del texto y las páginas que ocupa, contadas desde 1. */
export interface Bloque {
  readonly elemento: HTMLElement;
  readonly desde: number;
  readonly hasta: number;
  /** A qué altura empieza, desde el principio del texto de su primera página. */
  readonly arriba: number;
}

/** Dónde ha caído cada bloque. Los que no se ven no ocupan página. */
export function medirBloques(paginas: HTMLElement, anchoDeHoja: number): readonly Bloque[] {
  const marco = paginas.getBoundingClientRect();
  const relleno = Number.parseFloat(getComputedStyle(paginas).paddingBlockStart);
  const paginaDe = (x: number): number => Math.floor((x - marco.left + paginas.scrollLeft) / anchoDeHoja) + 1;
  return [...paginas.children].flatMap((elemento) => {
    if (!(elemento instanceof HTMLElement)) return [];
    const trozos = [...elemento.getClientRects()].filter(({ width, height }) => width > 0 && height > 0);
    const primero = trozos[0];
    if (primero === undefined) return [];
    const suyas = trozos.map(({ left }) => paginaDe(left));
    return [
      {
        elemento,
        desde: Math.min(...suyas),
        hasta: Math.max(...suyas),
        arriba: primero.top - marco.top - relleno,
      },
    ];
  });
}

const sinIdentificadores = (copia: Element): void => {
  copia.removeAttribute('id');
  for (const con of copia.querySelectorAll('[id]')) con.removeAttribute('id');
};

export function calcar(
  paginas: HTMLElement,
  bloques: readonly Bloque[],
  pagina: number,
  anchoDeHoja: number,
): HTMLElement {
  const cara = document.createElement('div');
  cara.className = 'cara';
  cara.inert = true;
  cara.ariaHidden = 'true';
  const lugar = bloques.findIndex(({ desde, hasta }) => desde <= pagina && hasta >= pagina);
  const primero = bloques[lugar];
  if (primero === undefined) return cara;
  // Dónde acaba la página depende también de lo que viene detrás: un título, o la frase que presenta un
  // listado, se van con él a la siguiente.
  const detras = bloques.findIndex(
    ({ elemento, desde }) => desde > pagina && getComputedStyle(elemento).breakAfter !== 'avoid',
  );
  const suyos = bloques.slice(lugar, detras === -1 ? undefined : detras + 1);

  const copia = document.createElement('div');
  copia.className = paginas.className;
  // El bloque de antes, vacío y del alto justo: el primero empieza donde empezaba, y las reglas que miran al
  // vecino, como la sangría de un párrafo que sigue a otro, siguen valiendo.
  const previo = primero.elemento.previousElementSibling;
  const hueco = document.createElement(previo?.tagName ?? 'div');
  hueco.className = previo?.className ?? '';
  hueco.style.cssText = `all: revert; display: block; margin: 0; padding: 0; border: 0; float: none; break-after: auto; inline-size: 0; block-size: ${Math.max(0, primero.arriba)}px`;
  copia.append(hueco);
  for (const { elemento } of suyos) {
    const suya = elemento.cloneNode(true);
    if (!(suya instanceof HTMLElement)) continue;
    sinIdentificadores(suya);
    copia.append(suya);
  }
  const sigue = copia.children[1];
  if (sigue instanceof HTMLElement) {
    sigue.style.marginBlockStart = '0';
    sigue.style.breakBefore = 'auto';
  }
  copia.style.transform = `translateX(${-(pagina - primero.desde) * anchoDeHoja}px)`;
  cara.append(copia);
  return cara;
}
