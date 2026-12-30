/**
 * Lleva cada lámina al principio de un pliego, como en un libro: el texto que la rodea sigue corriendo y llena las
 * páginas de antes. Va detrás del último bloque que cabe en una página derecha, a partir de donde la puso el autor, y si
 * lo que sigue es un párrafo, lo parte para que la página acabe en su última línea.
 *
 * Cada lámina ocupa un pliego justo, y lo que va detrás sigue a la misma altura de su página. Por eso basta con repartir el
 * capítulo una vez, sin ninguna, para saber dónde va cada una, y se ponen todas juntas. Repartirlo es lo que más tarda al
 * abrirlo. Si alguna no cae donde se esperaba, esa y las de detrás se colocan de una en una.
 *
 * Para buscar sitio se aparta: lo que va pegado al bloque siguiente, como el párrafo que presenta un listado, dejaría de
 * estarlo con ella en medio y el texto caería en otra página. Y después de ponerla se mira dónde ha quedado.
 *
 * Lo mismo se hace con un programa grabado cuando la ventana es baja y su lámina ocupa las dos páginas. Si la ventana
 * crece y vuelve a caber en una, regresa a donde lo puso el autor. El taller de L ocupa siempre las dos.
 *
 * Y con las imágenes del texto que llevan `data-flota`. La que no cabe en lo que queda de página sale al principio de la
 * siguiente, sea izquierda o derecha, y en la que deja sigue el texto. La última puede ser una viñeta, con `data-vineta`:
 * llena lo que haya quedado de la página en la que acaba el texto, y si queda poco no sale.
 */
import { correr, medirBloques, vaConElSiguiente } from '../armazon/calco.ts';
import type { Bloque } from '../armazon/calco.ts';
import { dondeAcaba, juntarParrafo, juntarParrafos, partirParrafo } from './partir.ts';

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

/** Una lámina, el sitio que le toca y por dónde se parte el párrafo que la sigue, si hay que partirlo. */
interface Plan {
  readonly pieza: Pieza;
  readonly sitio: Sitio;
  readonly corte: Range | null;
}

/** Lo último que se lee antes de la lámina: un bloque entero y, si no cabe el párrafo de detrás, su primera mitad. */
interface Sitio {
  readonly bloque: Bloque;
  readonly sigue?: HTMLElement;
}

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

/** De dónde se quitó. Las láminas las aparta la página en cuanto llega el texto (`Libro.astro`), y lo deja apuntado. */
function dondeEstaba(uno: HTMLElement): Comment | null {
  const suyo: unknown = origenes.get(uno) ?? Reflect.get(uno, 'origen');
  return suyo instanceof Comment ? suyo : null;
}

function origenDe(lamina: HTMLElement): Comment {
  const suyo = dondeEstaba(lamina);
  if (suyo !== null) {
    origenes.set(lamina, suyo);
    return suyo;
  }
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

/** Lo que no es una lámina y puede pedir un pliego: un programa grabado y el taller de L. */
const grabadosDe = (paginas: HTMLElement): readonly HTMLElement[] => [
  ...paginas.querySelectorAll<HTMLElement>(':scope > :is(es-ejecucion, estratos-taller)'),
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
  if (!elementos.some((uno) => dondeEstaba(uno) !== null)) return elementos;
  const suSitio = (uno: HTMLElement): Node => dondeEstaba(uno) ?? uno;
  return elementos.toSorted((a, b) => (vieneDespues(suSitio(a), suSitio(b)) ? -1 : 1));
}

/** Si detrás no queda más que láminas apartadas. */
function yaEstaAlFinal(uno: HTMLElement): boolean {
  let detras = uno.nextElementSibling;
  while (detras?.matches('.levantable, .otra-mitad') === true) detras = detras.nextElementSibling;
  return detras === null;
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
  const suelo =
    paginas.getBoundingClientRect().bottom - Number.parseFloat(getComputedStyle(paginas).paddingBlockEnd);
  const queda = cabeElPie ? Math.floor(suelo - vineta.getBoundingClientRect().bottom) : 0;
  if (queda < VINETA) vineta.style.display = 'none';
  else vineta.style.setProperty('--queda', `${String(queda)}px`);
}

/** Los finales de página, de `cada` en `cada`: con dos, los de una derecha, y detrás de cada uno empieza un pliego. */
function finales(bloques: readonly Bloque[], cada: number): readonly (Sitio & { readonly lugar: number })[] {
  return bloques.flatMap((bloque, lugar) => {
    const { elemento, hasta } = bloque;
    if (hasta % cada !== 0) return [];
    // El último que cabe en la página. Lo que va pegado a lo siguiente se va con ello.
    const ultimo = bloques
      .slice(lugar + 1)
      .find((otro) => otro.hasta > hasta || !seVaConLoSiguiente(otro.elemento));
    if ((ultimo !== undefined && ultimo.hasta <= hasta) || seVaConLoSiguiente(elemento)) return [];
    const detras = bloques[lugar + 1];
    if (detras?.elemento.tagName !== 'P' || detras.desde !== hasta) return [{ bloque, lugar }];
    // Un párrafo se parte una vez como mucho: si ya sigue a una imagen, se busca otro sitio.
    return detras.elemento.matches('[data-sigue]') ? [] : [{ bloque, lugar, sigue: detras.elemento }];
  });
}

/** Del que más conviene al que menos. Delante de donde la puso el autor, para que no salga antes de que se la nombre. */
function sitiosPara(origen: Comment, bloques: readonly Bloque[], cada: number): readonly Sitio[] {
  const siguiente = bloques.findIndex(({ elemento }) => vieneDespues(origen, elemento));
  const desde = (siguiente === -1 ? bloques.length : siguiente) - 1;
  const todos = finales(bloques, cada);
  return [
    ...todos.filter(({ lugar }) => lugar >= desde).slice(0, PRUEBAS.delante),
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
  const quedaron = colocados.get(paginas);
  if (!enBlanco && quedaron !== undefined && quedaron === comoEstan(paginas, ancho, hojas)) return;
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
  const apartar = ({ primera, todas }: Pieza): void => {
    for (const suyo of todas) suyo.style.display = 'none';
    // Quitar algo de en medio puede obligar a repasar los estilos de todo el capítulo. Si ya está al final, no se toca.
    if (!yaEstaAlFinal(primera)) paginas.append(...todas);
  };
  const ponerDetras = (detrasDe: ChildNode, { todas }: Pieza, sigue: HTMLElement | null = null): void => {
    detrasDe.after(...todas, ...(sigue === null ? [] : [sigue]));
    for (const suyo of todas) suyo.style.removeProperty('display');
  };
  const cortePara = ({ bloque, sigue }: Sitio): Range | null =>
    sigue === undefined ? null : dondeAcaba(sigue, (letra) => paginaDe(letra, paginas, ancho) > bloque.hasta);
  const empiezaPliego = ({ primera }: Pieza): boolean =>
    paginaDe(primera, paginas, ancho) % hojas === 1 % hojas;
  /** Prueba los finales de página, de `cada` en `cada`, hasta dar con uno que valga. */
  const colocarla = (pieza: Pieza, bloques: readonly Bloque[], cada: number, vale: () => boolean): boolean =>
    sitiosPara(pieza.origen, bloques, cada).some((sitio) => {
      const { bloque, sigue } = sitio;
      const corte = cortePara(sitio);
      const segunda = sigue === undefined || corte === null ? null : partirParrafo(sigue, corte);
      ponerDetras(segunda === null ? bloque.elemento : (sigue ?? bloque.elemento), pieza, segunda);
      if (vale()) return true;
      apartar(pieza);
      if (segunda !== null) juntarParrafo(segunda);
      return false;
    });

  /**
   * Pone todas las que puede con lo que se ve en una sola medida, y devuelve las que hay que colocar de una en una. Primero
   * se mira dónde va cada una, y solo entonces se cambia algo.
   */
  const ponerlasJuntas = (lista: readonly Pieza[]): readonly Pieza[] => {
    if (lista.length === 0) return lista;
    const bloques = medirBloques(paginas, ancho);
    const planes: Plan[] = [];
    for (const pieza of lista) {
      const [sitio] = sitiosPara(pieza.origen, bloques, hojas);
      // Un párrafo se parte una vez como mucho.
      const yaPartido = planes.some(
        ({ sitio: otro }) =>
          sitio?.sigue !== undefined && otro.sigue === sitio.sigue && otro.bloque !== sitio.bloque,
      );
      if (sitio === undefined || yaPartido) break;
      planes.push({ pieza, sitio, corte: cortePara(sitio) });
    }
    /** De un párrafo partido, su segunda mitad: ahí es donde acaba ahora. */
    const finales = new Map<HTMLElement, HTMLElement>();
    /** Lo último que se ha puesto detrás de cada bloque. */
    const enElSitio = new Map<Bloque, HTMLElement>();
    const segundas = new Map<Plan, HTMLElement>();
    for (const plan of planes) {
      const { pieza, sitio, corte } = plan;
      const { bloque, sigue } = sitio;
      // Si dos caen en el mismo sitio, van seguidas, en el orden en que se nombran.
      const otra = enElSitio.get(bloque);
      const segunda =
        otra !== undefined || sigue === undefined || corte === null ? null : partirParrafo(sigue, corte);
      if (sigue !== undefined && segunda !== null) {
        ponerDetras(sigue, pieza, segunda);
        segundas.set(plan, segunda);
        finales.set(sigue, segunda);
      } else ponerDetras(otra ?? finales.get(bloque.elemento) ?? bloque.elemento, pieza);
      enElSitio.set(bloque, pieza.todas.at(-1) ?? pieza.primera);
    }
    const mal = planes.findIndex(({ pieza }) => !empiezaPliego(pieza));
    const quedan = mal === -1 ? planes.length : mal;
    for (const plan of planes.slice(quedan)) {
      apartar(plan.pieza);
      const segunda = segundas.get(plan);
      if (segunda !== undefined) juntarParrafo(segunda);
    }
    return lista.slice(quedan);
  };

  for (const pieza of [...piezas, ...imagenes]) apartar(pieza);
  // Mientras llegaba el capítulo, las láminas no se veían: desde aquí, cada una se ve cuando está en su sitio.
  paginas.dataset['compuesto'] = '';
  // Las imágenes van antes que las láminas. Cada lámina corre lo que tiene detrás un pliego justo, y lo que ya estaba
  // puesto sigue a la misma altura de su página.
  for (const imagen of imagenes) ponerDetras(imagen.origen, imagen);
  for (const imagen of imagenes) {
    const anterior = loDeAntes(imagen.primera);
    const fin = anterior === null ? undefined : [...anterior.getClientRects()].at(-1);
    const suya = paginaDe(imagen.primera, paginas, ancho);
    if (fin === undefined || paginaEn(fin.left, paginas, ancho) === suya) continue;
    apartar(imagen);
    if (!colocarla(imagen, medirBloques(paginas, ancho), 1, () => true)) ponerDetras(imagen.origen, imagen);
  }
  // En el orden en que se leen, que es el de sus orígenes: la que se movió ya no está donde estaba.
  const enOrden = piezas.toSorted((a, b) => (vieneDespues(a.origen, b.origen) ? -1 : 1));
  // Un programa grabado no acaba con su pliego: lo que va detrás de él cambia de altura.
  for (const pieza of piden.length === 0 ? ponerlasJuntas(enOrden) : enOrden) {
    const bloques = medirBloques(paginas, ancho);
    if (colocarla(pieza, bloques, hojas, () => empiezaPliego(pieza))) continue;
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
  // Al cambiarla de sitio, el navegador devuelve al principio lo que se había corrido dentro, y le quita el foco.
  correr(paginas);
  if (enfocado instanceof HTMLElement && document.activeElement !== enfocado)
    enfocado.focus({ preventScroll: true });
}
