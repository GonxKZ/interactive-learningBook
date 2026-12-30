/**
 * La copia de una página, para doblarla mientras se pasa. Lleva solo lo que se ve en ella, y se compone con las
 * mismas columnas que la original: cada línea cae en el mismo sitio.
 *
 * De un bloque que sigue en otras páginas, como una lista larga, van los trozos de esta, dentro de las mismas cajas. Lo
 * que cuesta una copia es componerla, y en el glosario un solo bloque lleva más de tres mil elementos repartidos en casi
 * cuarenta páginas: copiarlo entero, tres veces para medir y otras tantas por franja, tardaba más de medio segundo.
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

/** Dónde han caído los hijos de algo. Los que no se ven no ocupan página. */
function medirHijos(padre: Element, paginas: HTMLElement, anchoDeHoja: number): readonly Bloque[] {
  const marco = paginas.getBoundingClientRect();
  const relleno = Number.parseFloat(getComputedStyle(paginas).paddingBlockStart);
  const paginaDe = (x: number): number => Math.floor((x - marco.left + paginas.scrollLeft) / anchoDeHoja) + 1;
  return [...padre.children].flatMap((elemento) => {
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

/** Dónde ha caído cada bloque del texto. */
export const medirBloques = (paginas: HTMLElement, anchoDeHoja: number): readonly Bloque[] =>
  medirHijos(paginas, paginas, anchoDeHoja);

const seVeEn =
  (pagina: number) =>
  ({ desde, hasta }: Bloque<unknown>): boolean =>
    desde <= pagina && hasta >= pagina;

/** De qué altura a qué altura les quita sitio un bloque a los de detrás. */
interface Ocupado {
  readonly arriba: number;
  readonly abajo: number;
}

/** Dos alturas que son la misma pueden salir distintas en las últimas cifras. */
const CASI = 0.1;

/**
 * Desde qué bloque hay que copiar para que la página salga igual. Casi siempre, el primero que se ve en ella. A veces hay que
 * empezar antes: si otro le quita sitio, como una nota que flota a su lado, por ese otro, que a su vez puede estar donde está
 * porque otra nota lo ha bajado. Y si la nota no cabía y saltó de página, por el párrafo que va detrás de ella y se quedó en
 * la anterior.
 */
export function principioDe<Elemento>(
  bloques: readonly Bloque<Elemento>[],
  pagina: number,
  loQueOcupa: (bloque: Bloque<Elemento>) => Ocupado | null,
): number {
  const primero = bloques.findIndex(seVeEn(pagina));
  const suyo = bloques[primero];
  if (suyo === undefined) return -1;
  const quienLeQuitaSitio = (lugar: number): number => {
    const bloque = bloques[lugar] ?? suyo;
    const { arriba } = loQueOcupa(bloque) ?? bloque;
    return bloques.slice(0, lugar).findIndex((otro) => {
      const ocupado = otro.desde === suyo.desde ? loQueOcupa(otro) : null;
      return ocupado !== null && ocupado.abajo > arriba - CASI;
    });
  };
  let lugar = primero;
  for (let quien = primero; quien !== -1; quien = quienLeQuitaSitio(lugar)) lugar = quien;
  const copiados = bloques.slice(lugar, bloques.findLastIndex(seVeEn(pagina)) + 1);
  const antes = Math.min(...copiados.map(({ desde }) => desde));
  return antes < suyo.desde ? principioDe(bloques, antes, loQueOcupa) : lugar;
}

/**
 * Les quitan sitio a los de detrás una nota que flota, con sus márgenes, y la letra grande con la que empieza el capítulo, si
 * tiene más renglones que su párrafo.
 */
function loQueOcupa({ elemento, arriba, abajo }: Bloque): Ocupado | null {
  const { float, marginBlockStart, marginBlockEnd, lineHeight } = getComputedStyle(elemento);
  if (float !== 'none')
    return {
      arriba: arriba - Number.parseFloat(marginBlockStart),
      abajo: abajo + Number.parseFloat(marginBlockEnd),
    };
  const letra = getComputedStyle(elemento, '::first-letter').getPropertyValue('initial-letter');
  const renglones = Number.parseFloat(letra);
  return Number.isNaN(renglones)
    ? null
    : { arriba, abajo: arriba + renglones * Number.parseFloat(lineHeight) };
}

/**
 * Hasta qué bloque hay que copiar, sin contarlo. Si lo último que se ve acaba en la página, hasta él: detrás se corta. Si
 * sigue en la siguiente, dónde se parte puede depender de lo que viene detrás: la frase que presenta un listado se va con
 * él, y entonces hay que copiarlo también.
 */
export function finalDe<Elemento>(
  bloques: readonly Bloque<Elemento>[],
  pagina: number,
  seVaConElSiguiente: (elemento: Elemento) => boolean,
): number {
  const ultimo = bloques.findLastIndex(seVeEn(pagina));
  const suyo = bloques[ultimo];
  if (suyo === undefined || suyo.hasta === pagina || !seVaConElSiguiente(suyo.elemento)) return ultimo + 1;
  const detras = bloques.findIndex(({ elemento }, lugar) => lugar > ultimo && !seVaConElSiguiente(elemento));
  return detras === -1 ? bloques.length : detras + 1;
}

/** Las reglas cuentan los hermanos de dos en dos, de tres en tres o hasta el octavo: módulo doce dicen lo mismo. */
const VUELTA = 12;
/** Cuántos hay que dejar delante de quien tenía tantos hermanos antes, para que siga cumpliendo las mismas reglas. */
export const cuantosDelante = (antes: number): number =>
  antes <= VUELTA ? antes : VUELTA + (antes % VUELTA);

/**
 * Desde un elemento hasta otro, también lo que no se ve. De los elementos depende qué párrafo sigue a cuál, y de los espacios
 * que hay entre ellos, lo que se separan dos palabras.
 */
function hermanos(primero: Element, ultimo: Element): readonly ChildNode[] {
  const lista: ChildNode[] = [primero];
  for (let uno: ChildNode = primero; uno !== ultimo && uno.nextSibling !== null;) {
    uno = uno.nextSibling;
    lista.push(uno);
  }
  return lista;
}

const FORZADO = /^(?:column|page|always|left|right)$/u;

/**
 * Por dónde se parte la copia lo dice la página, no las reglas de cada bloque: el corte cayó antes de él, cayó dentro, o ya
 * había empezado en una página anterior, y entonces aquí no lleva margen, ni relleno ni borde por arriba. Lo que quedó fuera
 * no se ve.
 *
 * Va en una marca, que `libro.css` convierte en reglas, y no en `style`. Un elemento propio, como `<ed-ejercicio>`, en la copia
 * no es de HTML (`mudo`), y ahí `style` es un atributo más: conservaba su margen, no cabía, y la copia salía corrida una página.
 */
type Corte = 'antes' | 'dentro' | 'empezado' | 'empezado-con-borde' | 'fuera';

const marcar = (copia: Element, corte: Corte): void => {
  copia.setAttribute(
    'data-corte-de-pagina',
    `${copia.getAttribute('data-corte-de-pagina') ?? ''} ${corte}`.trim(),
  );
};

/**
 * Ni `id` ni `name`. De las opciones que se llaman igual solo una puede estar marcada: al poner la copia en el documento, la
 * suya desmarcaría la que ha elegido quien lee.
 */
function sinNombres<Copia extends Element>(copia: Copia): Copia {
  for (const uno of [copia, ...copia.querySelectorAll('[id], [name]')]) {
    uno.removeAttribute('id');
    uno.removeAttribute('name');
  }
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
export function pintarLosLienzos(elemento: Element, copia: Element): void {
  const suyos = copia.querySelectorAll('canvas');
  elemento.querySelectorAll('canvas').forEach((original, i) => {
    // De uno que no mide nada no se puede copiar, y el navegador lo da por error.
    if (original.width > 0 && original.height > 0) suyos[i]?.getContext('2d')?.drawImage(original, 0, 0);
  });
}

/** Lo que se ha elegido en una lista desplegable no viaja con el nodo. */
function elegirLoMismo(elemento: Element, copia: Element): void {
  const suyas = copia.querySelectorAll('option');
  elemento.querySelectorAll('option').forEach(({ selected }, i) => {
    suyas[i]?.toggleAttribute('selected', selected);
  });
}

/**
 * Por dónde va lo que se corre dentro del texto, como un relato largo por su segunda hoja o un listado ancho. Tampoco viaja, y
 * se apunta en el propio elemento para que la copia se lo lleve. Mirarlo al copiar obligaría a preguntárselo a todo lo que hay
 * en la página. El aviso no sube hasta aquí, pero al bajar se oye.
 */
export function apuntarLoQueSeCorre(paginas: HTMLElement): void {
  paginas.addEventListener(
    'scroll',
    ({ target }) => {
      if (!(target instanceof HTMLElement) || target === paginas) return;
      target.setAttribute('data-corrido', `${String(target.scrollLeft)} ${String(target.scrollTop)}`);
    },
    { capture: true, passive: true },
  );
}

/** Deja una copia por donde iba el original. Tiene que estar ya en el documento. */
export function correr(copia: Element): void {
  for (const uno of copia.querySelectorAll('[data-corrido]')) {
    const [left = 0, top = 0] = (uno.getAttribute('data-corrido') ?? '').split(' ').map(Number);
    uno.scrollTo({ left, top, behavior: 'instant' });
  }
}

function copiaDe(elemento: Element): Element {
  const copia = elemento.cloneNode(true);
  if (!(copia instanceof Element)) throw new TypeError('Un bloque del texto es un elemento');
  pintarLosLienzos(elemento, copia);
  elegirLoMismo(elemento, copia);
  vaciarLoQueNoSeVe(elemento, copia);
  sinEstilos(copia);
  for (const dentro of copia.querySelectorAll('*')) mudo(dentro);
  return sinNombres(mudo(copia));
}

/** El mismo elemento sin nada dentro. Conserva su etiqueta y sus clases, que es lo que miran las reglas. */
function vacioDe(elemento: Element | null): HTMLElement {
  const vacio = elemento?.cloneNode(false);
  if (!(vacio instanceof HTMLElement)) return document.createElement('div');
  sinEstilos(vacio);
  return sinNombres(vacio);
}

/** Ocupa el sitio de todo lo que había antes de lo primero que se copia. */
function huecoDe(previo: Element | null): HTMLElement {
  const hueco = vacioDe(previo);
  hueco.style.cssText =
    'all: revert; display: block; margin: 0; padding: 0; border: 0; float: none; break-before: auto; break-inside: auto; inline-size: 0; block-size: 0';
  // Si el de antes no se ve, el hueco sí tiene que ocupar sitio.
  hueco.style.setProperty('display', 'block', 'important');
  return hueco;
}

/**
 * Aquí acaba la página: lo que falta detrás ya no se copia. De los dos que siguen queda la etiqueta, porque hay reglas que la
 * miran. Una nota, por ejemplo, solo va al margen si lleva detrás dos párrafos, y el segundo puede estar en la otra página.
 */
function corteDetrasDe(ultimo: Element): readonly Element[] {
  const sigue = ultimo.nextElementSibling;
  const fuera = [sigue, sigue?.nextElementSibling].flatMap((uno) =>
    uno instanceof HTMLElement ? [mudo(vacioDe(uno))] : [],
  );
  for (const uno of fuera) marcar(uno, 'fuera');
  const aqui = document.createElement('div');
  aqui.style.breakBefore = 'column';
  return [...fuera, aqui];
}

/** Lo último de dentro que ocupa sitio. */
function ultimoDe(elemento: Element): Element | null {
  let uno = elemento.lastElementChild;
  while (uno?.getClientRects().length === 0) uno = uno.previousElementSibling;
  return uno;
}

/**
 * Un título va con lo que titula, y un listado, con la frase que lo presenta: el corte no cae entre los dos. Lo que pide
 * lo último de dentro vale para todo él, y lo que pide lo primero, también.
 */
export function vaConElSiguiente(elemento: Element): boolean {
  for (let uno: Element | null = elemento; uno !== null; uno = ultimoDe(uno))
    if (getComputedStyle(uno).breakAfter === 'avoid') return true;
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
function dejarCortarAntes(bloque: Element): void {
  const primeros: Element[] = [];
  for (let uno: Element | null = bloque; uno !== null; uno = uno.firstElementChild) {
    primeros.push(uno);
    if (uno.hasAttribute('data-caja')) break;
  }
  const sueltos = primeros.filter((uno) => !FORZADO.test(getComputedStyle(uno).breakBefore));
  for (const uno of sueltos) marcar(uno, 'antes');
}

// — De un bloque largo, lo de esta página ——————————————————————————————————————————————————

/** Con menos que esto dentro, no compensa buscar qué parte se ve. */
const POCO = 40;
/**
 * Se copian enteros: una lámina no se parte y, si aún no tiene dibujo, sus reglas miran si le falta; las de una tabla o un
 * listado miran todos sus renglones.
 */
const DE_UNA_PIEZA = '[data-caja], .lamina, .codigo, .salida, table, pre';

/** Lo que lleva dentro algo que sigue en otras páginas, o nada si hay que copiarlo entero. */
function loDeDentro(
  { elemento, desde, hasta }: Bloque,
  paginas: HTMLElement,
  anchoDeHoja: number,
): readonly Bloque[] {
  if (desde === hasta || elemento.matches(DE_UNA_PIEZA)) return [];
  if (elemento.getElementsByTagName('*').length < POCO) return [];
  const { display, columnCount, columnWidth } = getComputedStyle(elemento);
  if (!/^(?:block|flow-root|inline)$/u.test(display) || columnCount !== 'auto' || columnWidth !== 'auto')
    return [];
  // Un texto suelto no se puede separar de los elementos que lleva al lado.
  if ([...elemento.childNodes].some((nodo) => nodo instanceof Text && nodo.data.trim() !== '')) return [];
  const dentro = medirHijos(elemento, paginas, anchoDeHoja);
  const enSuSitio = dentro.every(({ elemento: uno }) => {
    const { float, position } = getComputedStyle(uno);
    return float === 'none' && position !== 'absolute' && position !== 'fixed';
  });
  return enSuSitio ? dentro : [];
}

/** Lo primero que se copia, cuando no es el principio de un bloque del texto. */
interface Principio {
  readonly bloque: Bloque;
  readonly copia: Element;
  readonly hueco: HTMLElement;
}

/** El número que lleva un elemento de una lista. */
function numeroDe(elemento: HTMLLIElement): number {
  const lista = elemento.parentElement;
  let numero = lista instanceof HTMLOListElement ? lista.start : 1;
  for (const uno of lista?.children ?? []) {
    if (!(uno instanceof HTMLLIElement)) continue;
    if (uno.hasAttribute('value')) numero = uno.value;
    if (uno === elemento) break;
    numero += 1;
  }
  return numero;
}

/** Lo que se cuenta con `counter()` sigue por donde iba, aunque falten los de antes. */
function seguirLaCuenta(caja: HTMLElement, primero: Element, antes: number): void {
  const [contador, suma] = getComputedStyle(primero).counterIncrement.split(' ');
  if (contador !== undefined && suma !== undefined)
    caja.style.counterReset = `${contador} ${String(antes * Number(suma))}`;
}

/** Con sus mismos hermanos delante, aunque no se vean ni ocupen nada: hay reglas que los cuentan. */
const escondidos = (cuantos: number, etiqueta: string): readonly HTMLElement[] =>
  Array.from({ length: Math.max(0, cuantos) }, () => {
    const uno = document.createElement(etiqueta);
    uno.style.setProperty('display', 'none', 'important');
    return uno;
  });

interface Copiado {
  /** Y el corte, si detrás queda algo. */
  readonly copias: readonly Node[];
  readonly principio: Principio | null;
}

/**
 * Unos hermanos, desde uno de ellos hasta lo último que se ve en la página. El que sigue en otra va recortado: por detrás
 * siempre, y por delante solo si es el primero y no hay que copiar también lo que tiene antes.
 */
function copiarDesde(
  bloques: readonly Bloque[],
  primero: number,
  conSuPrincipio: boolean,
  pagina: number,
  paginas: HTMLElement,
  anchoDeHoja: number,
): Copiado {
  const final = finalDe(bloques, pagina, vaConElSiguiente);
  const [abre, cierra] = [bloques[primero], bloques[final - 1]];
  if (abre === undefined || cierra === undefined) return { copias: [], principio: null };
  const visto = bloques.findLast(seVeEn(pagina));
  // El que va pegado a los de detrás se copia entero: por dónde se parte depende de todo él.
  const entero = visto === cierra ? null : visto;
  let principio: Principio | null = null;
  const copias = hermanos(abre.elemento, cierra.elemento).map((nodo): Node => {
    if (!(nodo instanceof Element)) return nodo.cloneNode();
    const suyo = [abre, cierra].find((uno) => uno.elemento === nodo && uno !== entero);
    if (suyo === undefined) return copiaDe(nodo);
    const recorte = recortar(suyo, conSuPrincipio || suyo !== abre, pagina, paginas, anchoDeHoja);
    if (suyo === abre) ({ principio } = recorte);
    return recorte.copia;
  });
  return {
    copias: final === bloques.length ? copias : [...copias, ...corteDetrasDe(cierra.elemento)],
    principio,
  };
}

/** De un bloque, lo que se ve en una página, dentro de las mismas cajas. */
function recortar(
  bloque: Bloque,
  conSuPrincipio: boolean,
  pagina: number,
  paginas: HTMLElement,
  anchoDeHoja: number,
): { readonly copia: Element; readonly principio: Principio | null } {
  const dentro = loDeDentro(bloque, paginas, anchoDeHoja);
  const visto = dentro.findIndex(seVeEn(pagina));
  const primero = conSuPrincipio ? Math.min(visto, 0) : visto;
  const abre = dentro[primero];
  if (abre === undefined) return { copia: copiaDe(bloque.elemento), principio: null };

  const caja = vacioDe(bloque.elemento);
  // Está en más de una página, lo pidieran o no sus reglas: aquí tampoco puede irse entera a la siguiente.
  marcar(caja, 'dentro');
  const { copias, principio: masAdentro } = copiarDesde(
    dentro,
    primero,
    conSuPrincipio,
    pagina,
    paginas,
    anchoDeHoja,
  );
  const [copia] = copias;
  let principio = masAdentro;
  if (primero > 0 && copia instanceof Element) {
    const antes = [...bloque.elemento.children].indexOf(abre.elemento);
    const etiqueta = abre.elemento.localName;
    if (copia instanceof HTMLLIElement && abre.elemento instanceof HTMLLIElement)
      copia.value = numeroDe(abre.elemento);
    seguirLaCuenta(caja, abre.elemento, antes);
    if (masAdentro === null) {
      const hueco = huecoDe(abre.elemento.previousElementSibling);
      principio = { bloque: abre, copia, hueco };
      caja.append(...escondidos(cuantosDelante(antes) - 1, etiqueta), hueco);
    } else caja.append(...escondidos(cuantosDelante(antes), etiqueta));
  }
  // Donde empieza la caja queda en una página de antes: que no le quite sitio al hueco ni salte a otra. Con `clone`, el
  // borde y el relleno se repiten en cada página.
  if (principio !== null)
    marcar(
      caja,
      getComputedStyle(bloque.elemento).boxDecorationBreak === 'clone' ? 'empezado-con-borde' : 'empezado',
    );
  caja.append(...copias);
  return { copia: mudo(caja), principio };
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
  const lugar = principioDe(bloques, pagina, loQueOcupa);
  const primero = bloques[lugar];
  const recorte = copiarDesde(
    bloques,
    lugar,
    lugar < bloques.findIndex(seVeEn(pagina)),
    pagina,
    paginas,
    anchoDeHoja,
  );
  const [copiado] = recorte.copias;
  if (primero === undefined || !(copiado instanceof Element)) {
    donde.append(cara);
    return cara;
  }

  const copia = document.createElement('div');
  copia.className = paginas.className;
  const alPrincipio = huecoDe(primero.elemento.previousElementSibling);
  copia.append(alPrincipio, ...recorte.copias);
  const {
    bloque,
    copia: abre,
    hueco,
  } = recorte.principio ?? { bloque: primero, copia: copiado, hueco: alPrincipio };
  const previo = bloque.elemento.previousElementSibling;
  const corteDeAntes = previo === null ? 'auto' : getComputedStyle(previo).breakAfter;
  // Si abre página, el hueco llena la anterior entera: el corte vuelve a caer entre los dos y el navegador descarta los
  // mismos márgenes que en el original. Si no, llena lo que había encima.
  const abrePagina =
    bloque.arriba < 1 ||
    FORZADO.test(corteDeAntes) ||
    FORZADO.test(getComputedStyle(bloque.elemento).breakBefore) ||
    // Lo de antes, dentro del mismo bloque, se quedó en otra página.
    (recorte.principio !== null && bloque.desde === pagina);
  const sangria = getComputedStyle(bloque.elemento).textIndent;
  hueco.style.breakAfter = !abrePagina ? 'avoid' : FORZADO.test(corteDeAntes) ? corteDeAntes : 'auto';
  // Para medir, la mitad: con la altura entera, lo que baja un margen podría echar el bloque a otra página.
  const paraMedir = bloque.arriba / 2;
  hueco.style.blockSize = abrePagina ? 'var(--caja-alto)' : `${String(paraMedir)}px`;
  cara.append(copia);
  // Hasta aquí, todo lo que se ha mirado es del original: con la copia ya puesta, habría que componerla para nada.
  donde.append(cara);
  if (abrePagina) dejarCortarAntes(abre);
  // La sangría depende de los dos bloques de antes, y aquí solo hay uno.
  if (abre instanceof HTMLElement) abre.style.textIndent = sangria;

  const saltadas = pagina - bloque.desde + (abrePagina ? 1 : 0);
  copia.style.transform = `translateX(${String(-saltadas * anchoDeHoja)}px)`;
  if (abrePagina && recorte.principio !== null) {
    // Las cajas en las que va le quitan sitio en la página de antes: si pasara de ella, bajaría lo de esta.
    hueco.style.blockSize = `${String(hueco.getClientRects()[0]?.height ?? 0)}px`;
  } else if (!abrePagina) {
    // Los márgenes del primero ya están contados en su altura: lo que se haya bajado de más, se sube.
    const { paddingBlockStart } = getComputedStyle(copia);
    const altura =
      (abre.getClientRects()[0]?.top ?? 0) -
      copia.getBoundingClientRect().top -
      Number.parseFloat(paddingBlockStart);
    hueco.style.blockSize = `${String(Math.max(0, bloque.arriba - (altura - paraMedir)))}px`;
  }
  correr(copia);
  return cara;
}
