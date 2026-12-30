/**
 * Lleva cada lámina al principio de un pliego, como en un libro: el texto que la rodea sigue corriendo y llena las
 * páginas de antes. Va detrás del último bloque que cabe en una página derecha, a partir de donde la puso el autor, y si
 * lo que sigue es un párrafo, lo parte para que la página acabe en su última línea.
 *
 * Para buscar sitio se aparta: lo que va pegado al bloque siguiente, como el párrafo que presenta un listado, dejaría de
 * estarlo con ella en medio y el texto caería en otra página. Y después de ponerla se mira dónde ha quedado.
 *
 * Lo mismo se hace con un programa grabado cuando la ventana es baja y su lámina ocupa las dos páginas. Si la ventana
 * crece y vuelve a caber en una, regresa a donde lo puso el autor. El taller de L ocupa siempre las dos.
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

function origenDe(lamina: HTMLElement): Comment {
  const suyo = origenes.get(lamina);
  if (suyo !== undefined) return suyo;
  const origen = document.createComment('pliego');
  lamina.before(origen);
  origenes.set(lamina, origen);
  return origen;
}

const laminasDe = (paginas: HTMLElement): readonly HTMLElement[] => [
  ...paginas.querySelectorAll<HTMLElement>(':scope > .levantable'),
];

/** Lo que no es una lámina y puede pedir un pliego: un programa grabado y el taller de L. */
const grabadosDe = (paginas: HTMLElement): readonly HTMLElement[] => [
  ...paginas.querySelectorAll<HTMLElement>(':scope > :is(es-ejecucion, estratos-taller)'),
];

/** Si un programa grabado ocupa un pliego en esta ventana. Lo decide su hoja de estilos, que sabe lo que mide. */
const pideSuPliego = (grabado: HTMLElement): boolean => getComputedStyle(grabado).breakBefore === 'column';

/** En el orden en que los escribió el autor, estén ahora donde estén. */
export function comoLosEscribio(elementos: readonly HTMLElement[]): readonly HTMLElement[] {
  if (!elementos.some((uno) => origenes.has(uno))) return elementos;
  const suSitio = (uno: HTMLElement): Node => origenes.get(uno) ?? uno;
  return elementos.toSorted((a, b) => (vieneDespues(suSitio(a), suSitio(b)) ? -1 : 1));
}

/** La página en la que empieza algo, contada desde 1. */
function paginaDe(algo: Range | Element, paginas: HTMLElement, ancho: number): number {
  const { left } = algo.getBoundingClientRect();
  return Math.floor((left - paginas.getBoundingClientRect().left + paginas.scrollLeft) / ancho) + 1;
}

/** Los finales de una página derecha: detrás de cada uno empieza un pliego. */
function finales(bloques: readonly Bloque[], hojas: number): readonly (Sitio & { readonly lugar: number })[] {
  return bloques.flatMap((bloque, lugar) => {
    const { elemento, hasta } = bloque;
    if (hasta % hojas !== 0) return [];
    // El último que cabe en la página. Lo que va pegado a lo siguiente se va con ello.
    const ultimo = bloques
      .slice(lugar + 1)
      .find((otro) => otro.hasta > hasta || !seVaConLoSiguiente(otro.elemento));
    if ((ultimo !== undefined && ultimo.hasta <= hasta) || seVaConLoSiguiente(elemento)) return [];
    const detras = bloques[lugar + 1];
    return detras?.elemento.tagName === 'P' && detras.desde === hasta
      ? [{ bloque, lugar, sigue: detras.elemento }]
      : [{ bloque, lugar }];
  });
}

/** Del que más conviene al que menos. Delante de donde la puso el autor, para que no salga antes de que se la nombre. */
function sitiosPara(origen: Comment, bloques: readonly Bloque[], hojas: number): readonly Sitio[] {
  const siguiente = bloques.findIndex(({ elemento }) => vieneDespues(origen, elemento));
  const desde = (siguiente === -1 ? bloques.length : siguiente) - 1;
  const todos = finales(bloques, hojas);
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
  const piezas = [...laminasDe(paginas), ...grabadosDe(paginas).filter(pideSuPliego)].map((pieza) => {
    let anterior = pieza.previousElementSibling;
    while (anterior?.getClientRects().length === 0) anterior = anterior.previousElementSibling;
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
  const corridos = Array.from(
    paginas.querySelectorAll('[data-corre]'),
    (uno) => [uno, uno.scrollTop] as const,
  );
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
    ...piden.map((primera) => ({ primera, todas: [primera], origen: origenDe(primera) })),
  ];
  const apartar = ({ todas }: Pieza): void => {
    for (const suyo of todas) suyo.style.display = 'none';
    paginas.append(...todas);
  };
  const poner = ({ primera, todas }: Pieza, detrasDe: Element, sigue: HTMLElement | null): boolean => {
    detrasDe.after(...todas, ...(sigue === null ? [] : [sigue]));
    for (const suyo of todas) suyo.style.removeProperty('display');
    return paginaDe(primera, paginas, ancho) % hojas === 1 % hojas;
  };

  for (const pieza of piezas) apartar(pieza);
  // En el orden en que se leen, que es el de sus orígenes: la que se movió ya no está donde estaba.
  for (const pieza of piezas.toSorted((a, b) => (vieneDespues(a.origen, b.origen) ? -1 : 1))) {
    const bloques = medirBloques(paginas, ancho);
    const puesta = sitiosPara(pieza.origen, bloques, hojas).some(({ bloque, sigue }) => {
      const segunda =
        sigue === undefined
          ? null
          : partirParrafo(sigue, (letra) => paginaDe(letra, paginas, ancho) > bloque.hasta);
      if (poner(pieza, segunda === null ? bloque.elemento : (sigue ?? bloque.elemento), segunda)) return true;
      apartar(pieza);
      if (segunda !== null) juntarParrafo(segunda);
      return false;
    });
    if (puesta) continue;
    // Un capítulo que no llega a llenar un pliego: se deja una página en blanco, como en cualquier libro.
    const ultimo =
      bloques.findLast(({ elemento }) => !vieneDespues(pieza.origen, elemento)) ?? bloques.at(-1);
    if (ultimo === undefined || poner(pieza, ultimo.elemento, null)) continue;
    const enBlanco = document.createElement('div');
    enBlanco.className = 'otra-mitad';
    enBlanco.dataset['enBlanco'] = '';
    pieza.primera.before(enBlanco);
  }
  // Al cambiarla de sitio, el navegador devuelve al principio lo que corre dentro, y le quita el foco.
  for (const [uno, cuanto] of corridos) if (cuanto > 0) uno.scrollTop = cuanto;
  if (enfocado instanceof HTMLElement && document.activeElement !== enfocado)
    enfocado.focus({ preventScroll: true });
}
