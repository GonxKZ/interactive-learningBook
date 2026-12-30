/**
 * Lleva cada lámina al principio de un pliego, como en un libro: el texto que la rodea sigue corriendo y llena las
 * páginas de antes. Va detrás del último bloque que cabe en una página derecha, a partir de donde la puso el autor, y si
 * lo que sigue es un párrafo, lo parte para que la página acabe en su última línea.
 *
 * Para buscar sitio se aparta: lo que va pegado al bloque siguiente, como el párrafo que presenta un listado, dejaría de
 * estarlo con ella en medio y el texto caería en otra página. Y después de ponerla se mira dónde ha quedado.
 *
 * Lo mismo se hace con un programa grabado cuando la ventana es baja y su lámina ocupa las dos páginas. Si la ventana
 * crece y vuelve a caber en una, regresa a donde lo puso el autor.
 *
 * Y con las imágenes del texto que llevan `data-flota`. La que no cabe en lo que queda de página sale al principio de la
 * siguiente, sea izquierda o derecha, y en la que deja sigue el texto. La última puede ser una viñeta, con `data-vineta`:
 * llena lo que haya quedado de la página en la que acaba el texto, y si queda poco no sale.
 */
import { medirBloques, vaConElSiguiente } from '../armazon/calco.ts';
import type { Bloque } from '../armazon/calco.ts';
import { juntarParrafo, juntarParrafos, partirParrafo } from './partir.ts';

/** Donde la puso el autor. Al cambiar el tamaño de la ventana se vuelve a buscar sitio desde ahí. */
const origenes = new WeakMap<HTMLElement, Comment>();

/** Los sitios que se prueban delante de donde la puso el autor y, si ahí no hay ninguno bueno, detrás. */
const PRUEBAS = { delante: 3, detras: 2 } as const;

/** Lo que se lleva junto a un pliego: una lámina y la mitad que le guarda la otra página, o un programa grabado. */
interface Pieza {
  readonly primera: HTMLElement;
  readonly todas: readonly HTMLElement[];
  readonly origen: Comment;
}

/** Lo último que se lee antes de la lámina: un bloque entero y, si se parte el párrafo de detrás, su primera mitad. */
interface Sitio {
  readonly bloque: Bloque;
  readonly lugar: number;
  readonly parte: Parte | null;
  /** La página que acaba, y los renglones que quedan en blanco en ella. */
  readonly pagina: number;
  readonly libres: number;
}

/** Un párrafo que se parte, y qué letras suyas pasan al otro lado. */
interface Parte {
  readonly parrafo: HTMLElement;
  readonly pasa: (letra: Range) => boolean;
}

type DondeCae = (letra: Range) => number;

const vieneDespues = (origen: Node, bloque: Node): boolean =>
  (origen.compareDocumentPosition(bloque) & Node.DOCUMENT_POSITION_FOLLOWING) !== 0;

/** Un título va con lo que titula, y un párrafo que presenta un listado, con él. */
const seVaConLoSiguiente = (elemento: Element): boolean =>
  /^H[1-6]$/u.test(elemento.tagName) || vaConElSiguiente(elemento);

/** Viene detrás, aunque no siempre pegada: Astro escribe entre las dos el guion de la lámina. */
function suOtraMitad(lamina: HTMLElement): HTMLElement | null {
  for (let uno = lamina.nextElementSibling; uno !== null; uno = uno.nextElementSibling)
    if (uno instanceof HTMLElement && uno.matches('.otra-mitad')) return uno;
  return null;
}

function origenDe(lamina: HTMLElement): Comment {
  const suyo = origenes.get(lamina);
  if (suyo !== undefined) return suyo;
  const origen = document.createComment('pliego');
  lamina.before(origen);
  origenes.set(lamina, origen);
  return origen;
}

/** Lo que va sin compañía: un programa grabado, una imagen. */
const suelta = (primera: HTMLElement): Pieza => ({ primera, todas: [primera], origen: origenDe(primera) });

const laminasDe = (paginas: HTMLElement): readonly HTMLElement[] => [
  ...paginas.querySelectorAll<HTMLElement>(':scope > .levantable'),
];

const grabadosDe = (paginas: HTMLElement): readonly HTMLElement[] => [
  ...paginas.querySelectorAll<HTMLElement>(':scope > es-ejecucion'),
];

const imagenesDe = (paginas: HTMLElement): readonly HTMLElement[] => [
  ...paginas.querySelectorAll<HTMLElement>(':scope > [data-flota]'),
];

const vinetaDe = (paginas: HTMLElement): HTMLElement | null =>
  paginas.querySelector<HTMLElement>(':scope > [data-vineta]');

/** Si un programa grabado ocupa un pliego en esta ventana. Lo decide su hoja de estilos, que sabe lo que mide. */
const pideSuPliego = (grabado: HTMLElement): boolean => getComputedStyle(grabado).breakBefore === 'column';

/** En el orden en que los escribió el autor, estén ahora donde estén. */
export function comoLosEscribio(elementos: readonly HTMLElement[]): readonly HTMLElement[] {
  if (!elementos.some((uno) => origenes.has(uno))) return elementos;
  const suSitio = (uno: HTMLElement): Node => origenes.get(uno) ?? uno;
  return elementos.toSorted((a, b) => (vieneDespues(suSitio(a), suSitio(b)) ? -1 : 1));
}

/** Lo último que se ve delante de algo. */
function loDeAntes(algo: Element): Element | null {
  let anterior = algo.previousElementSibling;
  while (anterior?.getClientRects().length === 0) anterior = anterior.previousElementSibling;
  return anterior;
}

/** La página en la que empieza algo, contada desde 1. */
const paginaDe = (algo: Range | Element, paginas: HTMLElement, ancho: number): number =>
  paginaEn(algo.getBoundingClientRect().left, paginas, ancho);

const paginaEn = (x: number, paginas: HTMLElement, ancho: number): number =>
  Math.floor((x - paginas.getBoundingClientRect().left + paginas.scrollLeft) / ancho) + 1;

/** Lo menos que mide de alto una viñeta para que se vea lo que hay en ella, en píxeles. */
const VINETA = 144;

/** Le da a la viñeta el alto que queda en la página donde acaba el texto. */
function llenarElFinal(vineta: HTMLElement, paginas: HTMLElement, ancho: number): void {
  // Sin alto, lo que ocupa es su pie y el aire de alrededor.
  vineta.style.setProperty('--queda', '0px');
  vineta.style.removeProperty('display');
  const fin = [...(loDeAntes(vineta)?.getClientRects() ?? [])].at(-1);
  const cabeElPie =
    fin !== undefined && paginaEn(fin.left, paginas, ancho) === paginaDe(vineta, paginas, ancho);
  const queda = cabeElPie ? Math.floor(sueloDe(paginas) - vineta.getBoundingClientRect().bottom) : 0;
  if (queda < VINETA) vineta.style.display = 'none';
  else vineta.style.setProperty('--queda', `${String(queda)}px`);
}

/** Dónde acaba el texto en todas las páginas. */
const sueloDe = (paginas: HTMLElement): number =>
  paginas.getBoundingClientRect().bottom - Number.parseFloat(getComputedStyle(paginas).paddingBlockEnd);

/** Los renglones que caben todavía debajo de un bloque, en la página en la que acaba. */
function renglonesLibres({ elemento }: Bloque, paginas: HTMLElement): number {
  const fin = [...elemento.getClientRects()].at(-1)?.bottom ?? 0;
  const alto = Number.parseFloat(getComputedStyle(paginas.querySelector(':scope > p') ?? paginas).lineHeight);
  return Math.max(0, (sueloDe(paginas) - fin) / alto);
}

/** Un párrafo se parte una vez como mucho. */
const sePuedePartir = ({ elemento }: Bloque): boolean =>
  elemento.tagName === 'P' && !elemento.matches('[data-sigue]');

/** Los renglones que tiene un párrafo en cada una de sus páginas. */
function susRenglones({ elemento }: Bloque): { readonly alto: number; readonly cuantos: readonly number[] } {
  const alto = Number.parseFloat(getComputedStyle(elemento).lineHeight);
  return { alto, cuantos: [...elemento.getClientRects()].map(({ height }) => Math.round(height / alto)) };
}

/** Un párrafo que no cabe. De uno de tres renglones, Chrome deja el último solo al otro lado: pasa entero. */
function porDondeAcaba(bloque: Bloque, pagina: number, caeEn: DondeCae): Parte | null {
  if ((susRenglones(bloque).cuantos.at(-1) ?? 0) < 2) return null;
  return { parrafo: bloque.elemento, pasa: (letra) => caeEn(letra) > pagina };
}

/**
 * Un párrafo que cabe, pero presenta un listado que ya no, pasa con él. Si es largo pasan solo sus dos últimos renglones y
 * los demás llenan la página: es como lo parte el navegador cuando no hay una lámina en medio.
 */
function susDosUltimos(bloque: Bloque, pagina: number, caeEn: DondeCae): Parte | null {
  const { alto, cuantos } = susRenglones(bloque);
  const suyo = [...bloque.elemento.getClientRects()].at(-1);
  if (suyo === undefined || (cuantos.at(-1) ?? 0) < 4) return null;
  const penultimo = suyo.bottom - 2 * alto;
  const pasa = (letra: Range): boolean => {
    const { top, bottom } = letra.getBoundingClientRect();
    return caeEn(letra) >= pagina && (top + bottom) / 2 > penultimo;
  };
  return { parrafo: bloque.elemento, pasa };
}

/** Lo último que queda delante de una lámina que se ponga al acabar una página. */
function alFinalDe(
  pagina: number,
  bloques: readonly Bloque[],
  caeEn: DondeCae,
  paginas: HTMLElement,
): Sitio | null {
  const siguiente = bloques.findIndex(({ hasta }) => hasta > pagina);
  const pasa = bloques[siguiente];
  let lugar = (siguiente === -1 ? bloques.length : siguiente) - 1;
  if (pasa?.elemento.tagName === 'P' && pasa.desde <= pagina) {
    const bloque = bloques[lugar];
    if (bloque === undefined || !sePuedePartir(pasa)) return null;
    // Con su primera mitad se queda lo que va con él, como su título.
    const parte = porDondeAcaba(pasa, pagina, caeEn);
    if (parte !== null) return { bloque, lugar, parte, pagina, libres: 0 };
  }
  // Lo que va con lo que pasa se va también.
  for (; ; lugar -= 1) {
    const [antes, bloque] = [bloques[lugar - 1], bloques[lugar]];
    if (bloque?.hasta !== pagina) return null;
    const libres = renglonesLibres(bloque, paginas);
    if (!seVaConLoSiguiente(bloque.elemento)) return { bloque, lugar, parte: null, pagina, libres };
    const parte = antes !== undefined && sePuedePartir(bloque) ? susDosUltimos(bloque, pagina, caeEn) : null;
    if (antes !== undefined && parte !== null)
      return { bloque: antes, lugar: lugar - 1, parte, pagina, libres: libres + 2 };
  }
}

/** Los finales de página, de `cada` en `cada`: con dos, los de una derecha, y detrás de cada uno empieza un pliego. */
function finales(
  bloques: readonly Bloque[],
  cada: number,
  caeEn: DondeCae,
  paginas: HTMLElement,
): readonly Sitio[] {
  const ultima = Math.max(0, ...bloques.map(({ hasta }) => hasta));
  return Array.from({ length: Math.floor(ultima / cada) }, (_, i) =>
    alFinalDe((i + 1) * cada, bloques, caeEn, paginas),
  ).filter((sitio) => sitio !== null);
}

/** Alejarla una página de donde se la nombra se nota tanto como dejar dos renglones en blanco. */
const ALEJARLA = 2;

/**
 * Del que más conviene al que menos. Delante de donde la puso el autor, para que no salga antes de que se la nombre, y donde
 * la página quede más llena. Y detrás de la anterior, para que se lean en su orden.
 */
function sitiosPara(
  origen: Comment,
  anterior: Element | undefined,
  bloques: readonly Bloque[],
  cada: number,
  caeEn: DondeCae,
  paginas: HTMLElement,
): readonly Sitio[] {
  const siguiente = bloques.findIndex(({ elemento }) => vieneDespues(origen, elemento));
  const desde = (siguiente === -1 ? bloques.length : siguiente) - 1;
  const primero = bloques.findIndex(({ elemento }) => elemento === anterior);
  const todos = finales(bloques, cada, caeEn, paginas).filter(({ lugar }) => lugar >= primero);
  const cuesta = ({ pagina, libres }: Sitio): number => libres + ALEJARLA * pagina;
  return [
    ...todos
      .filter(({ lugar }) => lugar >= desde)
      .slice(0, PRUEBAS.delante)
      .sort((a, b) => cuesta(a) - cuesta(b)),
    ...todos
      .filter(({ lugar }) => lugar < desde)
      .slice(-PRUEBAS.detras)
      .reverse(),
  ];
}

/** Cómo quedó cada libro la última vez. */
const colocados = new WeakMap<HTMLElement, string>();

/**
 * Dónde está cada pieza y dónde acaba lo último que se lee antes. Si nada de eso ha cambiado, el texto sigue llenando
 * las páginas de antes hasta la misma línea.
 */
function comoEstan(paginas: HTMLElement, ancho: number, hojas: number): string {
  const { left, top } = paginas.getBoundingClientRect();
  const enElLibro = ({ right, bottom }: DOMRect): string =>
    [right - left + paginas.scrollLeft, bottom - top].map(Math.round).join();
  const texto = document.createRange();
  const vineta = vinetaDe(paginas);
  const suyas = [
    ...laminasDe(paginas),
    ...grabadosDe(paginas).filter(pideSuPliego),
    ...imagenesDe(paginas),
    ...(vineta === null ? [] : [vineta]),
  ];
  const piezas = suyas.map((pieza) => {
    const anterior = loDeAntes(pieza);
    if (anterior !== null) texto.selectNodeContents(anterior);
    const renglon = anterior === null ? undefined : [...texto.getClientRects()].at(-1);
    return [
      pieza.id,
      // Un programa grabado sigue en otras páginas, con su listado: cuenta dónde empieza.
      enElLibro(pieza.getClientRects()[0] ?? pieza.getBoundingClientRect()),
      anterior === null ? '' : enElLibro(anterior.getBoundingClientRect()),
      renglon === undefined ? '' : enElLibro(renglon),
    ].join(' ');
  });
  return [ancho, paginas.clientHeight, hojas, ...piezas].join('\n');
}

export function ponerEnSuPliego(paginas: HTMLElement, ancho: number, hojas: number): void {
  // Colocarlas obliga a repartir el capítulo entero dos o tres veces. Si están como quedaron, no se tocan. Con una página
  // en blanco se vuelve a probar siempre, por si ya hay texto que la llene.
  const enBlanco = paginas.querySelector(':scope > [data-en-blanco]') !== null;
  if (!enBlanco && colocados.get(paginas) === comoEstan(paginas, ancho, hojas)) return;
  colocar(paginas, ancho, hojas);
  colocados.set(paginas, comoEstan(paginas, ancho, hojas));
}

function colocar(paginas: HTMLElement, ancho: number, hojas: number): void {
  const enfocado = document.activeElement;
  juntarParrafos(paginas);
  for (const hueco of paginas.querySelectorAll(':scope > [data-en-blanco]')) hueco.remove();
  const { piden = [], caben = [] } = Object.groupBy(grabadosDe(paginas), (uno) =>
    pideSuPliego(uno) ? 'piden' : 'caben',
  );
  for (const cabe of caben) origenes.get(cabe)?.after(cabe);
  const piezas: readonly Pieza[] = [
    ...laminasDe(paginas).flatMap((primera) => {
      const otraMitad = suOtraMitad(primera);
      return otraMitad === null ? [] : [{ primera, todas: [primera, otraMitad], origen: origenDe(primera) }];
    }),
    ...piden.map(suelta),
  ];
  const imagenes = imagenesDe(paginas).map(suelta);
  const vineta = vinetaDe(paginas);
  if (vineta !== null) vineta.style.display = 'none';
  const apartar = ({ todas }: Pieza): void => {
    for (const suyo of todas) suyo.style.display = 'none';
    paginas.append(...todas);
  };
  const ponerDetras = (detrasDe: ChildNode, { todas }: Pieza, sigue: HTMLElement | null = null): void => {
    detrasDe.after(...todas, ...(sigue === null ? [] : [sigue]));
    for (const suyo of todas) suyo.style.removeProperty('display');
  };
  const caeEn: DondeCae = (letra) => paginaDe(letra, paginas, ancho);
  const empiezaPliego = ({ primera }: Pieza): boolean =>
    paginaDe(primera, paginas, ancho) % hojas === 1 % hojas;
  /** Prueba los finales de página, de `cada` en `cada`, hasta dar con uno que valga. */
  const colocarla = (
    pieza: Pieza,
    anterior: Element | undefined,
    bloques: readonly Bloque[],
    cada: number,
    vale: () => boolean,
  ): boolean =>
    sitiosPara(pieza.origen, anterior, bloques, cada, caeEn, paginas).some(({ bloque, parte }) => {
      const segunda = parte === null ? null : partirParrafo(parte.parrafo, parte.pasa);
      // Si no hay por dónde partirlo, pasa entero, y lo que va con él no se puede quedar.
      if (segunda === null && seVaConLoSiguiente(bloque.elemento)) return false;
      ponerDetras(segunda === null || parte === null ? bloque.elemento : parte.parrafo, pieza, segunda);
      if (vale()) return true;
      apartar(pieza);
      if (segunda !== null) juntarParrafo(segunda);
      return false;
    });

  for (const pieza of [...piezas, ...imagenes]) apartar(pieza);
  // Las imágenes van antes que las láminas. Cada lámina corre lo que tiene detrás un pliego justo, y lo que ya estaba
  // puesto sigue a la misma altura de su página.
  for (const imagen of imagenes) ponerDetras(imagen.origen, imagen);
  for (const imagen of imagenes) {
    const anterior = loDeAntes(imagen.primera);
    const fin = anterior === null ? undefined : [...anterior.getClientRects()].at(-1);
    const suya = paginaDe(imagen.primera, paginas, ancho);
    if (fin === undefined || paginaEn(fin.left, paginas, ancho) === suya) continue;
    apartar(imagen);
    if (!colocarla(imagen, undefined, medirBloques(paginas, ancho), 1, () => true))
      ponerDetras(imagen.origen, imagen);
  }
  // En el orden en que se leen, que es el de sus orígenes: la que se movió ya no está donde estaba.
  const enOrden = piezas.toSorted((a, b) => (vieneDespues(a.origen, b.origen) ? -1 : 1));
  for (const [cual, pieza] of enOrden.entries()) {
    const bloques = medirBloques(paginas, ancho);
    const anterior = enOrden[cual - 1]?.todas.at(-1);
    if (colocarla(pieza, anterior, bloques, hojas, () => empiezaPliego(pieza))) continue;
    // Un capítulo que no llega a llenar un pliego: se deja una página en blanco, como en cualquier libro.
    const ultimo =
      bloques.findLast(({ elemento }) => !vieneDespues(pieza.origen, elemento)) ?? bloques.at(-1);
    if (ultimo === undefined) continue;
    ponerDetras(ultimo.elemento, pieza);
    if (empiezaPliego(pieza)) continue;
    const enBlanco = document.createElement('div');
    enBlanco.className = 'otra-mitad';
    enBlanco.dataset['enBlanco'] = '';
    pieza.primera.before(enBlanco);
  }
  if (vineta !== null) llenarElFinal(vineta, paginas, ancho);
  // Al cambiarla de sitio, el navegador quita el foco de lo que hubiera dentro.
  if (enfocado instanceof HTMLElement && document.activeElement !== enfocado)
    enfocado.focus({ preventScroll: true });
}
