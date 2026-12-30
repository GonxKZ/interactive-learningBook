/**
 * La copia de una página, para doblarla mientras se pasa. Lleva solo los bloques que se ven en ella, y se
 * compone con las mismas columnas que la original: cada línea cae en el mismo sitio.
 */

/** Un bloque del texto y las páginas que ocupa, contadas desde 1. */
export interface Bloque<Elemento = HTMLElement> {
  readonly elemento: Elemento;
  readonly desde: number;
  readonly hasta: number;
  /** A qué altura empieza y acaba en su primera página, desde el principio del texto. */
  readonly arriba: number;
  readonly abajo: number;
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
    // Una lámina de lado a lado del libro está en dos páginas, aunque sea un solo trozo.
    const doble = elemento.dataset['caja'] === 'doble';
    const suyas = trozos.flatMap(({ left, right }) => [
      paginaDe(left),
      ...(doble ? [paginaDe(right - 1)] : []),
    ]);
    return [
      {
        elemento,
        desde: Math.min(...suyas),
        hasta: Math.max(...suyas),
        arriba: primero.top - marco.top - relleno,
        abajo: primero.bottom - marco.top - relleno,
      },
    ];
  });
}

const seVeEn =
  (pagina: number) =>
  ({ desde, hasta }: Bloque<unknown>): boolean =>
    desde <= pagina && hasta >= pagina;

/**
 * Desde qué bloque hay que copiar para que la página salga igual. Casi siempre, el primero que se ve en
 * ella. Dos veces hay que empezar antes, y las dos por una nota: si flota al lado de ese bloque, por la nota;
 * y si la nota no cabía y saltó de página, por el párrafo que va detrás de ella y se quedó en la anterior.
 */
export function principioDe<Elemento>(
  bloques: readonly Bloque<Elemento>[],
  pagina: number,
  flota: (elemento: Elemento) => boolean,
): number {
  const primero = bloques.findIndex(seVeEn(pagina));
  const suyo = bloques[primero];
  if (suyo === undefined) return -1;
  const vistos = bloques.slice(primero, bloques.findLastIndex(seVeEn(pagina)) + 1);
  const antes = Math.min(...vistos.map(({ desde }) => desde));
  if (antes < suyo.desde) return principioDe(bloques, antes, flota);
  const nota = bloques.findIndex(
    ({ elemento, desde, abajo }, lugar) =>
      lugar < primero && desde === suyo.desde && abajo > suyo.arriba && flota(elemento),
  );
  return nota === -1 ? primero : nota;
}

/**
 * Hasta qué bloque hay que copiar, sin contarlo. Dónde acaba una página depende también de lo que viene
 * detrás: un título, o la frase que presenta un listado, se van con él a la siguiente.
 */
export function finalDe<Elemento>(
  bloques: readonly Bloque<Elemento>[],
  pagina: number,
  seVaConElSiguiente: (elemento: Elemento) => boolean,
): number {
  const ultimo = bloques.findLastIndex(seVeEn(pagina));
  const detras = bloques.findIndex(({ elemento }, lugar) => lugar > ultimo && !seVaConElSiguiente(elemento));
  return detras === -1 ? bloques.length : detras + 1;
}

/** Desde un elemento hasta otro, también los que no se ven: de ellos depende qué párrafo sigue a cuál. */
function hermanos(primero: Element, ultimo: Element): readonly Element[] {
  const lista = [primero];
  for (let uno = primero; uno !== ultimo && uno.nextElementSibling !== null;) {
    uno = uno.nextElementSibling;
    lista.push(uno);
  }
  return lista;
}

const FORZADO = /^(?:column|page|always|left|right)$/u;

function sinIdentificadores<Copia extends Element>(copia: Copia): Copia {
  copia.removeAttribute('id');
  for (const con of copia.querySelectorAll('[id]')) con.removeAttribute('id');
  return copia;
}

/**
 * Un elemento propio, como `<ed-predice>`, se prepara al entrar en el documento: pone botones, escucha.
 * En la copia no debe hacerlo. Fuera del espacio de nombres de HTML es un elemento cualquiera, y las reglas
 * de estilo que lo nombran siguen valiendo.
 */
function mudo(vivo: Element): Element {
  if (!vivo.localName.includes('-')) return vivo;
  const copia = document.createElementNS(null, vivo.localName);
  for (const { name, value } of vivo.attributes) copia.setAttribute(name, value);
  copia.append(...vivo.childNodes);
  vivo.replaceWith(copia);
  return copia;
}

/**
 * Astro deja hojas de estilo entre los párrafos. Copiada, una hoja con `@layer` hace que Chrome vuelva a cargar todas
 * las letras del libro, al poner la copia y al quitarla. Se copian vacías: su sitio cuenta para saber qué sigue a qué.
 */
function sinEstilos(copia: Element): void {
  for (const uno of [copia, ...copia.querySelectorAll('style, link')])
    if (uno.matches('style')) uno.textContent = '';
    else if (uno.matches('link')) uno.removeAttribute('href');
}

/**
 * De una lámina, en cada momento, se ve uno de sus relatos y uno de sus dos dibujos. Son miles de trazos y la hoja que
 * vuela lleva muchas copias: en ellas va solo lo que se está viendo, y de lo demás, su hueco.
 */
function vaciarLoQueNoSeVe(elemento: Element, copia: Element): void {
  const suyos = copia.querySelectorAll('[data-a-ratos]');
  elemento.querySelectorAll('[data-a-ratos]').forEach((original, i) => {
    if (!original.checkVisibility({ visibilityProperty: true })) suyos[i]?.replaceChildren();
  });
}

/** Un lienzo se copia en blanco: lo que tiene pintado hay que pasarlo aparte. */
function pintarLosLienzos(elemento: Element, copia: Element): void {
  const suyos = copia.querySelectorAll('canvas');
  elemento.querySelectorAll('canvas').forEach((original, i) => {
    // De uno que no mide nada no se puede copiar, y el navegador lo da por error.
    if (original.width > 0 && original.height > 0) suyos[i]?.getContext('2d')?.drawImage(original, 0, 0);
  });
}

/** Lo que corre dentro de su marco vuelve al principio al copiarlo, y hay que bajarlo hasta donde estaba. */
const loQueCorre = (bloques: readonly Element[]): readonly Element[] =>
  bloques.flatMap((bloque) => [...bloque.querySelectorAll('[data-corre]')]);

function copiaDe(elemento: Element): Element {
  const copia = elemento.cloneNode(true);
  if (!(copia instanceof Element)) throw new TypeError('Un bloque del texto es un elemento');
  pintarLosLienzos(elemento, copia);
  vaciarLoQueNoSeVe(elemento, copia);
  sinEstilos(copia);
  for (const dentro of copia.querySelectorAll('*')) mudo(dentro);
  return sinIdentificadores(mudo(copia));
}

/** El bloque de antes, vacío. Conserva su etiqueta y sus clases, que es lo que miran las reglas del siguiente. */
function huecoDe(previo: Element | null): HTMLElement {
  const hueco = previo?.cloneNode(false);
  return hueco instanceof HTMLElement ? sinIdentificadores(hueco) : document.createElement('div');
}

/** Un título va con lo que titula, y un listado, con la frase que lo presenta: el corte no cae entre los dos. */
export function vaConElSiguiente(elemento: Element): boolean {
  if (getComputedStyle(elemento).breakAfter === 'avoid') return true;
  let sigue = elemento.nextElementSibling;
  while (sigue?.getClientRects().length === 0) sigue = sigue.nextElementSibling;
  for (let uno = sigue; uno !== null; uno = uno.firstElementChild)
    if (getComputedStyle(uno).breakBefore === 'avoid') return true;
  return false;
}

/**
 * En el original el corte cayó aquí, lo pidieran o no sus reglas: en la copia, que nada lo impida. Primero se mira y
 * después se cambia, porque mirar tras cada cambio obliga a componerlo todo otra vez. Una lámina no se parte: por
 * dentro da igual.
 */
function dejarCortarAntes(bloque: Element | undefined): void {
  const primeros: HTMLElement[] = [];
  for (
    let uno: Element | null | undefined = bloque;
    uno instanceof HTMLElement;
    uno = uno.firstElementChild
  ) {
    primeros.push(uno);
    if (uno.dataset['caja'] !== undefined) break;
  }
  const sueltos = primeros.filter((uno) => !FORZADO.test(getComputedStyle(uno).breakBefore));
  for (const uno of sueltos) uno.style.breakBefore = 'auto';
}

/** La página copiada, puesta en `donde`: hay que tenerla en el documento para poder medirla. */
export function calcar(
  paginas: HTMLElement,
  bloques: readonly Bloque[],
  pagina: number,
  anchoDeHoja: number,
  donde: HTMLElement,
): HTMLElement {
  const cara = document.createElement('div');
  cara.className = 'cara';
  cara.inert = true;
  cara.ariaHidden = 'true';
  const lugar = principioDe(bloques, pagina, (elemento) => getComputedStyle(elemento).float !== 'none');
  const primero = bloques[lugar];
  const ultimo = bloques[finalDe(bloques, pagina, vaConElSiguiente) - 1];
  if (primero === undefined || ultimo === undefined) {
    donde.append(cara);
    return cara;
  }

  const copia = document.createElement('div');
  copia.className = paginas.className;
  const previo = primero.elemento.previousElementSibling;
  const hueco = huecoDe(previo);
  const corteDeAntes = previo === null ? 'auto' : getComputedStyle(previo).breakAfter;
  // Si el bloque abre página, el hueco llena la anterior entera: el corte vuelve a caer entre los dos y el
  // navegador descarta los mismos márgenes que en el original. Si no, llena lo que había encima.
  const abrePagina =
    primero.arriba < 1 ||
    FORZADO.test(corteDeAntes) ||
    FORZADO.test(getComputedStyle(primero.elemento).breakBefore);
  const sangria = getComputedStyle(primero.elemento).textIndent;
  hueco.style.cssText =
    'all: revert; display: block; margin: 0; padding: 0; border: 0; float: none; break-before: auto; break-inside: auto; inline-size: 0';
  // Si el de antes no se ve, el hueco sí tiene que ocupar sitio.
  hueco.style.setProperty('display', 'block', 'important');
  hueco.style.breakAfter = !abrePagina ? 'avoid' : FORZADO.test(corteDeAntes) ? corteDeAntes : 'auto';
  // Para medir, la mitad: con la altura entera, lo que baja un margen podría echar el bloque a otra página.
  const paraMedir = primero.arriba / 2;
  hueco.style.blockSize = abrePagina ? 'var(--caja-alto)' : `${paraMedir}px`;
  const originales = hermanos(primero.elemento, ultimo.elemento);
  const suyos = originales.map(copiaDe);
  const corridos = loQueCorre(originales).map(({ scrollTop }) => scrollTop);
  copia.append(hueco, ...suyos);
  cara.append(copia);
  // Hasta aquí, todo lo que se ha mirado es del original: con la copia ya puesta, habría que componerla para nada.
  donde.append(cara);
  if (abrePagina) dejarCortarAntes(suyos[0]);
  // La sangría depende de los dos bloques de antes, y aquí solo hay uno.
  if (suyos[0] instanceof HTMLElement) suyos[0].style.textIndent = sangria;

  const saltadas = pagina - primero.desde + (abrePagina ? 1 : 0);
  copia.style.transform = `translateX(${-saltadas * anchoDeHoja}px)`;
  loQueCorre(suyos).forEach((suyo, i) => {
    const cuanto = corridos[i] ?? 0;
    if (cuanto > 0) suyo.scrollTop = cuanto;
  });
  const [abre] = suyos;
  if (!abrePagina && abre !== undefined) {
    // Los márgenes del primero ya están contados en su altura: lo que se haya bajado de más, se sube.
    const { paddingBlockStart } = getComputedStyle(copia);
    const altura =
      (abre.getClientRects()[0]?.top ?? 0) -
      copia.getBoundingClientRect().top -
      Number.parseFloat(paddingBlockStart);
    hueco.style.blockSize = `${Math.max(0, primero.arriba - (altura - paraMedir))}px`;
  }
  return cara;
}
