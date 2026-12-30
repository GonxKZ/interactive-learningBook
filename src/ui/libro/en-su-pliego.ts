/**
 * Lleva cada lámina al principio de un pliego, como en un libro: el texto que la rodea sigue corriendo y llena las
 * páginas de antes. Va detrás del último bloque que cabe en una página derecha, a partir de donde la puso el autor, y si
 * lo que sigue es un párrafo, lo parte para que la página acabe en su última línea.
 *
 * Cada lámina ocupa un pliego justo, y casi siempre lo que va detrás sigue a la misma altura de su página. Por eso basta con
 * repartir el capítulo una vez, sin ninguna, para saber dónde van muchas, y se ponen juntas. Repartirlo es lo que más tarda
 * al abrirlo. Detrás de una que cambia la altura de lo que sigue, se vuelve a medir.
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

/** Lo último que se lee antes de la lámina: un bloque entero y, si se parte el párrafo de detrás, su primera mitad. */
interface Sitio {
  readonly bloque: Bloque;
  readonly lugar: number;
  readonly parte: Parte | null;
  /** La página que acaba ahí. */
  readonly pagina: number;
  /**
   * Los renglones que deja en blanco en ella lo que pasa entero al otro lado. Si la página ya acababa ahí, ninguno, y con la
   * lámina puesta lo de detrás sigue a la misma altura de la suya.
   */
  readonly vacios: number;
  readonly blanco: number;
}

/** Un párrafo que se parte, y qué letras suyas pasan al otro lado. */
interface Parte {
  readonly parrafo: HTMLElement;
  readonly pasa: (letra: Range) => boolean;
}

/** Una lámina, el sitio que le toca y por dónde se parte el párrafo que la sigue, si hay que partirlo. */
interface Plan {
  readonly pieza: Pieza;
  readonly sitio: Sitio;
  readonly corte: Range | null;
  /** Lo que se lee antes de ella, y a qué altura de su página acaba. Con la lámina puesta tiene que acabar a la misma. */
  readonly antes: Range | HTMLElement;
  readonly acaba: number;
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

/** A qué altura de su última página acaba algo. */
const alturaA = (algo: Range | Element): number => [...algo.getClientRects()].at(-1)?.bottom ?? 0;

/** A qué altura acaba el texto de una página llena. */
const sueloDe = (paginas: HTMLElement): number =>
  paginas.getBoundingClientRect().bottom - Number.parseFloat(getComputedStyle(paginas).paddingBlockEnd);

/** De un párrafo, lo que queda delante de un corte. Sigue valiendo cuando ya se ha partido por él. */
function loDeDelante(parrafo: HTMLElement, corte: Range): Range {
  const delante = document.createRange();
  delante.setStart(parrafo, 0);
  delante.setEnd(corte.startContainer, corte.startOffset);
  return delante;
}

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
  libres: (bloque: Bloque) => number,
): Sitio | null {
  const siguiente = bloques.findIndex(({ hasta }) => hasta > pagina);
  const pasa = bloques[siguiente];
  const ultimo = (siguiente === -1 ? bloques.length : siguiente) - 1;
  const empezado = pasa !== undefined && pasa.desde <= pagina;
  if (empezado && pasa.elemento.tagName === 'P') {
    const bloque = bloques[ultimo];
    if (bloque === undefined || !sePuedePartir(pasa)) return null;
    // Con su primera mitad se queda lo que va con él, como su título.
    const parte = porDondeAcaba(pasa, pagina, caeEn);
    if (parte !== null) return { bloque, lugar: ultimo, parte, pagina, vacios: 0, blanco: 0 };
  }
  // Lo que va con lo que pasa se va también.
  for (let lugar = ultimo; ; lugar -= 1) {
    const [antes, bloque] = [bloques[lugar - 1], bloques[lugar]];
    if (bloque?.hasta !== pagina) return null;
    if (!seVaConLoSiguiente(bloque.elemento)) {
      const yaAcababa = lugar === ultimo && !empezado;
      return { bloque, lugar, parte: null, pagina, vacios: yaAcababa ? 0 : libres(bloque), blanco: libres(bloque) };
    }
    const parte = antes !== undefined && sePuedePartir(bloque) ? susDosUltimos(bloque, pagina, caeEn) : null;
    if (antes !== undefined && parte !== null)
      return { bloque: antes, lugar: lugar - 1, parte, pagina, vacios: libres(bloque) + 2, blanco: libres(bloque) + 2 };
  }
}

/** Los finales de página, de `cada` en `cada`: con dos, los de una derecha, y detrás de cada uno empieza un pliego. */
function finales(
  bloques: readonly Bloque[],
  cada: number,
  caeEn: DondeCae,
  paginas: HTMLElement,
): readonly Sitio[] {
  const suelo = sueloDe(paginas);
  const renglon = Number.parseFloat(getComputedStyle(paginas).lineHeight);
  const libres = ({ elemento }: Bloque): number => Math.max(0, (suelo - alturaA(elemento)) / renglon);
  const ultima = Math.max(0, ...bloques.map(({ hasta }) => hasta));
  return Array.from({ length: Math.floor(ultima / cada) }, (_, i) =>
    alFinalDe((i + 1) * cada, bloques, caeEn, libres),
  ).filter((sitio) => sitio !== null);
}

/** Cuál es el último bloque que hay delante de algo. */
const antesDe = (algo: Node, bloques: readonly Bloque[]): number =>
  bloques.findLastIndex(({ elemento }) => !vieneDespues(algo, elemento));

/** Alejarla una página de donde se la nombra se nota tanto como dejar dos renglones en blanco. */
const ALEJARLA = 2;
const cuesta = ({ pagina, vacios, blanco }: Sitio): number => {
  const manera: unknown = Reflect.get(globalThis, 'MANERA');
  return (manera === 'cerca' ? 0 : manera === 'lleno' ? blanco : vacios) + ALEJARLA * pagina;
};

/**
 * Del que más conviene al que menos. Delante de donde la puso el autor, para que no salga antes de que se la nombre, y ahí,
 * donde la página se quede más llena sin alejarla demasiado.
 */
function sitiosPara(origen: Node, bloques: readonly Bloque[], todos: readonly Sitio[]): readonly Sitio[] {
  const desde = antesDe(origen, bloques);
  return [
    ...todos
      .filter(({ lugar }) => lugar >= desde)
      .slice(0, PRUEBAS.delante)
      .toSorted((a, b) => cuesta(a) - cuesta(b)),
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
  const apartar = ({ primera, todas }: Pieza): void => {
    for (const suyo of todas) suyo.style.display = 'none';
    // Quitar algo de en medio puede obligar a repasar los estilos de todo el capítulo. Si ya está al final, no se toca.
    if (!yaEstaAlFinal(primera)) paginas.append(...todas);
  };
  const ponerDetras = (detrasDe: ChildNode, { todas }: Pieza, sigue: HTMLElement | null = null): void => {
    detrasDe.after(...todas, ...(sigue === null ? [] : [sigue]));
    for (const suyo of todas) suyo.style.removeProperty('display');
  };
  const caeEn: DondeCae = (letra) => paginaDe(letra, paginas, ancho);
  const empiezaPliego = ({ primera }: Pieza): boolean =>
    paginaDe(primera, paginas, ancho) % hojas === 1 % hojas;
  const cortePara = ({ parte }: Sitio): Range | null =>
    parte === null ? null : dondeAcaba(parte.parrafo, parte.pasa);
  /** Si el párrafo no tiene por dónde partirse, pasa entero, y lo que va con él no se puede quedar. */
  const seQuedaria = ({ bloque }: Sitio, corte: Range | null): boolean =>
    corte === null && seVaConLoSiguiente(bloque.elemento);
  /** Prueba unos sitios hasta dar con uno que valga. */
  const colocarla = (pieza: Pieza, sitios: readonly Sitio[], vale: () => boolean): boolean =>
    sitios.some((sitio) => {
      const { bloque, parte } = sitio;
      const corte = cortePara(sitio);
      if (seQuedaria(sitio, corte)) return false;
      const segunda = parte === null || corte === null ? null : partirParrafo(parte.parrafo, corte);
      ponerDetras(segunda === null || parte === null ? bloque.elemento : parte.parrafo, pieza, segunda);
      if (vale()) return true;
      apartar(pieza);
      if (segunda !== null) juntarParrafo(segunda);
      return false;
    });

  /** Dónde ha caído cada bloque, y los sitios que quedan. Se leen en el orden en que se escribieron, detrás de la última. */
  const medir = (
    cada: number,
    anterior: Node | null = null,
  ): { readonly bloques: readonly Bloque[]; readonly primero: number; readonly sitios: readonly Sitio[] } => {
    Reflect.set(globalThis, 'MEDIDAS', Number(Reflect.get(globalThis, 'MEDIDAS') ?? 0) + 1);
    const bloques = medirBloques(paginas, ancho);
    const primero = anterior === null ? 0 : antesDe(anterior, bloques);
    const sitios = finales(bloques, cada, caeEn, paginas).filter(({ lugar }) => lugar >= primero);
    return { bloques, primero, sitios };
  };

  /** Lo que se puede poner con lo que se ve en una sola medida. Aquí solo se mira: no se cambia nada. */
  const planear = (lista: readonly Pieza[], anterior: Node | null): readonly Plan[] => {
    const { bloques, sitios } = medir(hojas, anterior);
    const planes: Plan[] = [];
    for (const pieza of lista) {
      const [sitio] = sitiosPara(pieza.origen, bloques, sitios);
      if (sitio === undefined) break;
      const { bloque, parte, vacios } = sitio;
      const yaPartido = planes.some(
        ({ sitio: otro }) => otro !== sitio && parte !== null && otro.parte?.parrafo === parte.parrafo,
      );
      const corte = cortePara(sitio);
      // Un párrafo se parte una vez como mucho.
      if (yaPartido || seQuedaria(sitio, corte)) break;
      const antes = parte === null || corte === null ? bloque.elemento : loDeDelante(parte.parrafo, corte);
      planes.push({ pieza, sitio, corte, antes, acaba: alturaA(antes) });
      // Lo que va detrás de esta cambia de altura, y hay que volver a medirlo. Un programa grabado no acaba con su pliego.
      if (vacios > 0 || (parte !== null && corte === null) || pieza.todas.length === 1) break;
    }
    return planes;
  };

  /** Pone unas cuantas a la vez, y devuelve cuántas han quedado bien. De la primera que no, en adelante, se apartan. */
  const ponerlasJuntas = (planes: readonly Plan[]): number => {
    /** De un párrafo que se parte, su segunda mitad: ahí es donde acaba ahora. */
    const segundas = new Map<HTMLElement, HTMLElement>();
    /** Lo último que se ha puesto en cada sitio. Si dos caen en el mismo, van seguidas, en el orden en que se nombran. */
    const enElSitio = new Map<Sitio, HTMLElement>();
    const partidos = planes.map(({ pieza, sitio, corte }) => {
      const { bloque, parte } = sitio;
      const otra = enElSitio.get(sitio);
      enElSitio.set(sitio, pieza.todas.at(-1) ?? pieza.primera);
      const segunda =
        otra !== undefined || parte === null || corte === null ? null : partirParrafo(parte.parrafo, corte);
      if (parte !== null && segunda !== null) {
        ponerDetras(parte.parrafo, pieza, segunda);
        segundas.set(parte.parrafo, segunda);
      } else ponerDetras(otra ?? segundas.get(bloque.elemento) ?? bloque.elemento, pieza);
      return segunda;
    });
    const mal = planes.findIndex(({ pieza, antes, acaba }) => {
      const ahora = antes instanceof HTMLElement ? (segundas.get(antes) ?? antes) : antes;
      return !empiezaPliego(pieza) || Math.abs(alturaA(ahora) - acaba) > 1;
    });
    if (mal === -1) return planes.length;
    for (const { pieza } of planes.slice(mal)) apartar(pieza);
    for (const segunda of partidos.slice(mal)) if (segunda !== null) juntarParrafo(segunda);
    return mal;
  };

  /** Pone una sola, midiendo cada vez. */
  const ponerla = (pieza: Pieza, anterior: Node | null): void => {
    const { bloques, primero, sitios } = medir(hojas, anterior);
    if (colocarla(pieza, sitiosPara(pieza.origen, bloques, sitios), () => empiezaPliego(pieza))) return;
    // Un capítulo que no llega a llenar un pliego: se deja una página en blanco, como en cualquier libro.
    const ultimo = bloques[Math.max(primero, antesDe(pieza.origen, bloques))];
    if (ultimo === undefined) return;
    ponerDetras(ultimo.elemento, pieza);
    if (empiezaPliego(pieza)) return;
    const enBlanco = document.createElement('div');
    enBlanco.className = 'otra-mitad';
    enBlanco.dataset['enBlanco'] = '';
    pieza.primera.before(enBlanco);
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
    const { bloques, sitios } = medir(1);
    if (!colocarla(imagen, sitiosPara(imagen.origen, bloques, sitios), () => true))
      ponerDetras(imagen.origen, imagen);
  }
  // En el orden en que se leen, que es el de sus orígenes: la que se movió ya no está donde estaba.
  let quedan: readonly Pieza[] = piezas.toSorted((a, b) => (vieneDespues(a.origen, b.origen) ? -1 : 1));
  let anterior: Node | null = null;
  while (quedan.length > 0) {
    const juntas = ponerlasJuntas(planear(quedan, anterior));
    const [primera] = quedan;
    if (juntas === 0 && primera !== undefined) ponerla(primera, anterior);
    const puestas = Math.max(1, juntas);
    anterior = quedan[puestas - 1]?.todas.at(-1) ?? null;
    quedan = quedan.slice(puestas);
  }
  if (vineta !== null) llenarElFinal(vineta, paginas, ancho);
  // Al cambiarla de sitio, el navegador quita el foco de lo que hubiera dentro.
  if (enfocado instanceof HTMLElement && document.activeElement !== enfocado)
    enfocado.focus({ preventScroll: true });
}
