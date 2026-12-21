/**
 * Las piezas de un componente que necesita saber qué lleva dentro. `<Opcion>`, `<Respuesta>`, `<Pista>` y
 * `<Solucion>` no dibujan nada por su cuenta: dejan una marca en su sitio y guardan su contenido. El que
 * las rodea recoge las marcas, en orden, y dibuja el conjunto entero. Así sabe cuántas hay y dónde va cada
 * cosa, sin depender del orden en que Astro ejecuta los componentes.
 */
export type Pieza =
  | {
      readonly clase: 'opcion';
      readonly contenido: string;
      readonly correcta?: boolean | undefined;
      readonly salida?: string | undefined;
    }
  | { readonly clase: 'respuesta' | 'pista' | 'solucion'; readonly contenido: string };

/** Lo que nunca escribe un autor: así una marca no se confunde con el texto. */
const SEPARADOR = '\u2063';
const MARCA = /\u2063pieza-(\d+)\u2063/gu;

const piezasPorPagina = new WeakMap<object, Map<number, Pieza>>();

/** Guarda una pieza para la página y devuelve la marca que la sustituye en el HTML. */
export function dejarPieza(pagina: object, pieza: Pieza): string {
  const piezas = piezasPorPagina.get(pagina) ?? new Map<number, Pieza>();
  piezasPorPagina.set(pagina, piezas);
  const numero = piezas.size + 1;
  piezas.set(numero, pieza);
  return `${SEPARADOR}pieza-${numero}${SEPARADOR}`;
}

/** Lo que se lee de un HTML, sin etiquetas ni marcas. */
const texto = (html: string): string =>
  html
    .replace(MARCA, ' ')
    .replace(/<[^>]*>/gu, ' ')
    .replace(/\s+/gu, ' ')
    .trim();

/**
 * Las piezas cuyas marcas hay en este HTML, en orden, y lo que queda al quitarlas: etiquetas aparte, lo que
 * sobra es texto escrito fuera de una pieza.
 */
export function recogerPiezas(pagina: object, html: string): { piezas: readonly Pieza[]; sobra: string } {
  const guardadas = piezasPorPagina.get(pagina);
  const piezas: Pieza[] = [];
  for (const [, numero] of html.matchAll(MARCA)) {
    const pieza = guardadas?.get(Number(numero));
    if (pieza !== undefined) piezas.push(pieza);
  }
  return { piezas, sobra: texto(html) };
}

export interface Separado {
  /** El HTML que hay antes de la primera pieza. */
  readonly antes: string;
  readonly piezas: readonly Pieza[];
  /** Texto suelto entre las piezas o detrás de ellas. */
  readonly sobra: string;
  /** Una pieza ha caído dentro del párrafo, la lista o la cita de encima: falta una línea en blanco. */
  readonly pegada: boolean;
}

/** Las etiquetas de un párrafo, una lista o una cita que quedan por cerrar, de dentro afuera. */
function porCerrar(html: string): readonly string[] {
  const abiertas: string[] = [];
  for (const [, cierra, etiqueta = ''] of html.matchAll(/<(\/?)(p|ul|ol|li|blockquote)(?=[\s>])/gu)) {
    if (cierra === '') abiertas.unshift(etiqueta);
    else abiertas.shift();
  }
  return abiertas;
}

/** Como `recogerPiezas`, pero con texto propio delante de la primera, que se conserva tal cual. */
export function separarPiezas(pagina: object, html: string): Separado {
  const corte = html.indexOf(SEPARADOR);
  const antes = (corte === -1 ? html : html.slice(0, corte)).trim();
  const abiertas = corte === -1 ? [] : porCerrar(antes);
  return {
    antes: antes + abiertas.map((etiqueta) => `</${etiqueta}>`).join(''),
    ...recogerPiezas(pagina, corte === -1 ? '' : html.slice(corte)),
    pegada: abiertas.length > 0,
  };
}

/** Escrito en la misma línea que sus etiquetas, MDX no mete el texto en un párrafo: se le pone aquí. */
export function enBloque(html: string): string {
  const dibujado = html.trim();
  const yaLoEsta = /^<(p|ul|ol|pre|div|table|blockquote|figure|dl|h[2-6]|section|[a-z]+-[a-z-]+)[\s>]/u;
  return dibujado === '' || yaLoEsta.test(dibujado) ? dibujado : `<p>${dibujado}</p>`;
}
