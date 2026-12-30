/**
 * Un texto que no cabe en su sitio sigue a la vuelta.
 *
 * El texto va en columnas del alto que haya (`vuelta.css`) y las que no caben quedan a la derecha, tapadas. Se corta
 * siempre entre dos líneas, como en cualquier columna: nadie tiene que decir por dónde. Se pasa de hoja en hoja, y una
 * hoja son las columnas que se ven a la vez. La última línea dice en cuál se está, lleva a la siguiente y, desde la
 * segunda, también a la de antes.
 */
export interface Vuelta {
  /** Mira si cabe todo y en cuántas hojas. Se llama al cambiar el texto, el tamaño o lo que se lee. */
  readonly medir: () => void;
  /** Si se ve la hoja en la que se está. Al cambiar el texto de sitio, el navegador lo deja en la primera y no lo dice. */
  readonly enSuHoja: () => boolean;
  /** Pasa a la hoja donde está algo de dentro del texto. */
  readonly irA: (donde: HTMLElement) => void;
  /** Olvida por dónde se iba. Se llama al dejar de leer: la próxima vez se empieza por la primera hoja. */
  readonly olvidar: () => void;
}

/**
 * Escribe algo solo si no es lo que ya pone. Se cambian las letras y no el nodo: con un nodo nuevo, el navegador vuelve a
 * mirar los estilos con `:has()` de medio capítulo.
 */
export function escribir(donde: HTMLElement, que: string): void {
  if (donde.textContent === que) return;
  const { childNodes, firstChild } = donde;
  if (childNodes.length === 1 && firstChild instanceof Text) firstChild.data = que;
  else donde.textContent = que;
}

/** Lo que se perdona al comparar medidas, en píxeles: el navegador redondea unas y otras no. */
const HOLGURA = 8;

/** De una hoja a la siguiente: lo que mide una y el hueco entre dos columnas. */
function medidasDe(texto: HTMLElement): { readonly hueco: number; readonly paso: number } {
  const { width, columnGap } = getComputedStyle(texto);
  const hueco = Number.parseFloat(columnGap) || 0;
  return { hueco, paso: (Number.parseFloat(width) || 0) + hueco };
}

/** Las hojas que ocupa con el alto que tiene ahora. Mientras no se ve no mide nada, y cuenta como una. */
function hojasDe(texto: HTMLElement): number {
  const { hueco, paso } = medidasDe(texto);
  return paso > hueco ? Math.max(1, Math.ceil((texto.scrollWidth - HOLGURA) / paso)) : 1;
}

/** De qué depende el reparto en hojas: de lo que mide el sitio y de lo que mide la letra. */
function repartoDe(texto: HTMLElement): string {
  return [texto.clientWidth, texto.clientHeight, getComputedStyle(texto).fontSize].join();
}

/** En qué hoja ha caído un tramo del texto. Lo que no ocupa sitio no está en ninguna. */
function hojaDe(texto: HTMLElement, tramo: Range): number | null {
  const [primera] = tramo.getClientRects();
  if (primera === undefined) return null;
  const desdeElPrincipio = primera.left - texto.getBoundingClientRect().left + texto.scrollLeft;
  return Math.floor((desdeElPrincipio + 1) / medidasDe(texto).paso);
}

/**
 * Una letra, por el nodo en el que está y su lugar en él. No se guarda su `Range`, porque al rehacer las páginas el libro
 * lleva la lámina de una a otra, y al mover un nodo el navegador vacía los que haya dentro.
 */
interface Letra {
  readonly nodo: Node;
  readonly lugar: number;
}

/** Por dónde se va, para encontrarlo cuando el texto se reparta de otra manera. */
interface Lugar {
  /** La primera letra de la hoja, o la de aquello a lo que se ha ido. */
  readonly primera: Letra;
  /** Otra que está a un cuarto de la hoja, o la última si no llega tan abajo. */
  readonly masAbajo: Letra;
  /** Las letras que cabían a lo ancho. */
  readonly ancho: number;
}

/** Las letras que caben a lo ancho, a una por cada cuerpo. Cambia al girar el teléfono y al agrandar la letra. */
function anchoDe(texto: HTMLElement): number {
  return texto.clientWidth / Number.parseFloat(getComputedStyle(texto).fontSize);
}

function tramoDe({ nodo, lugar }: Letra): Range {
  const tramo = document.createRange();
  const largo = nodo.textContent?.length ?? 0;
  tramo.setStart(nodo, Math.min(lugar, largo));
  tramo.setEnd(nodo, Math.min(lugar + 1, largo));
  return tramo;
}

/** Dice si una caja está en la hoja que se ve. */
function enLaHoja(texto: HTMLElement): (caja: DOMRect) => boolean {
  const { left, right } = texto.getBoundingClientRect();
  return (caja) => caja.width > 0 && caja.right > left + 1 && caja.left < right - 1;
}

/**
 * Las letras de algo que caen donde vale, en el orden en que se leen, y a qué altura está cada una. Una fuente abierta
 * cuelga de la palabra que la abrió, pero está encima de la página y no es del texto.
 */
function* letrasDe(
  algo: HTMLElement,
  vale: (caja: DOMRect) => boolean,
): Generator<{ readonly letra: Letra; readonly arriba: number }> {
  const cajaDe = (tramo: Range): DOMRect | undefined => [...tramo.getClientRects()].find(vale);
  // El nombre de cada obra citada se oye y no se ve. Va en un solo renglón, que llega hasta la hoja siguiente.
  const textos = document.createTreeWalker(algo, NodeFilter.SHOW_ELEMENT | NodeFilter.SHOW_TEXT, (nodo) => {
    if (!(nodo instanceof Element)) return NodeFilter.FILTER_ACCEPT;
    return nodo.matches('[popover]') || getComputedStyle(nodo).clipPath !== 'none'
      ? NodeFilter.FILTER_REJECT
      : NodeFilter.FILTER_SKIP;
  });
  while (textos.nextNode() !== null) {
    const { currentNode: nodo } = textos;
    const entero = document.createRange();
    entero.selectNodeContents(nodo);
    if (cajaDe(entero) === undefined) continue;
    for (const { index: lugar } of (nodo.textContent ?? '').matchAll(/[\p{L}\p{N}]/gu)) {
      const letra = { nodo, lugar };
      const caja = cajaDe(tramoDe(letra));
      if (caja !== undefined) yield { letra, arriba: caja.top };
    }
  }
}

function lugarDe(texto: HTMLElement): Lugar | null {
  const { top, height } = texto.getBoundingClientRect();
  const vistas: Letra[] = [];
  for (const { letra, arriba } of letrasDe(texto, enLaHoja(texto))) {
    vistas.push(letra);
    if (arriba > top + height / 4) break;
  }
  const [primera, masAbajo] = [vistas[0], vistas.at(-1)];
  return primera === undefined || masAbajo === undefined
    ? null
    : { primera, masAbajo, ancho: anchoDe(texto) };
}

function boton(clase: string, dice: string): HTMLButtonElement {
  const uno = document.createElement('button');
  uno.type = 'button';
  uno.className = clase;
  uno.textContent = dice;
  return uno;
}

/**
 * @param raiz Lleva `data-sigue` cuando hay más de una hoja: es lo que deja libre la última línea.
 * @param donde Aquí se escribe esa línea, abajo del todo.
 * @param leyendo El texto que se está leyendo, que puede cambiar.
 */
export function ponerVuelta(
  raiz: HTMLElement,
  donde: HTMLElement,
  leyendo: () => HTMLElement | undefined,
): Vuelta {
  const [atras, cuenta, sigue] = [
    boton('vuelta-atras', 'atrás'),
    document.createElement('span'),
    boton('vuelta', 'sigue'),
  ];
  const linea = document.createElement('p');
  linea.className = 'linea-de-vuelta';
  // Se esconde con el estilo. Hay reglas con `:has([hidden])`, y tocar ese atributo cuesta lo mismo que un nodo.
  linea.style.display = 'none';
  linea.append(atras, cuenta, sigue);
  donde.append(linea);

  /** El texto que se midió la última vez, en cuántas hojas se reparte y cuál se ve, contando desde cero. */
  let medido: HTMLElement | undefined;
  let hojas = 1;
  let hoja = 0;
  /** Con qué medidas se repartió. */
  let reparto = '';
  /** Por dónde se va. Al principio no hace falta. */
  let lugar: Lugar | null = null;

  const ir = (texto: HTMLElement, cual: number): void => {
    hoja = Math.min(Math.max(cual, 0), hojas - 1);
    const { hueco, paso } = medidasDe(texto);
    const corrido = texto.scrollLeft;
    // Si la última hoja no está llena, el navegador no la enseña desde su principio sin decirle dónde acaba.
    if (hojas > 1) texto.style.setProperty('--fin', `${String(hojas * paso - hueco - 1)}px`);
    if (hoja > 0 || corrido > 0) texto.scrollLeft = hoja * paso;
    // Al esconderse con el foco dentro, el teclado se quedaría sin sitio.
    if (hoja === 0 && document.activeElement === atras) sigue.focus({ preventScroll: true });
    atras.style.visibility = hoja === 0 ? 'hidden' : '';
    escribir(cuenta, `${String(hoja + 1)} de ${String(hojas)}`);
    escribir(sigue, hoja === hojas - 1 ? 'al principio' : 'sigue');
  };

  /**
   * En qué hoja se sigue leyendo. Si caben otras letras a lo ancho, porque se ha girado el teléfono o se ha agrandado la
   * letra, se va a la que tenga la primera, para no saltarse nada. Si caben las mismas, lo que cambia son unas líneas.
   * Entonces la primera puede haberse quedado al final de la hoja anterior, casi todo lo demás sigue en la que se estaba
   * leyendo, y se busca la de más abajo.
   */
  const dondeSigue = (texto: HTMLElement): number => {
    if (lugar === null) return 0;
    const letra = anchoDe(texto) === lugar.ancho ? lugar.masAbajo : lugar.primera;
    return hojaDe(texto, tramoDe(letra)) ?? 0;
  };

  const medir = (): void => {
    const texto = leyendo();
    if (texto === undefined) return;
    // Otro texto se empieza por el principio. El mismo con otro tamaño tiene otras hojas, y se sigue por donde se iba.
    if (texto !== medido) lugar = null;
    medido = texto;
    texto.style.removeProperty('--fin');
    // La línea de abajo también ocupa. Primero se mira si cabe todo sin ella. Al quitarla puede haber una columna menos,
    // y el navegador echa el texto atrás: por eso después se vuelve a la hoja.
    raiz.toggleAttribute('data-sigue', false);
    hojas = hojasDe(texto);
    raiz.toggleAttribute('data-sigue', hojas > 1);
    linea.style.display = hojas > 1 ? '' : 'none';
    if (hojas > 1) hojas = hojasDe(texto);
    reparto = repartoDe(texto);
    ir(texto, dondeSigue(texto));
  };

  const enSuHoja = (): boolean => {
    const texto = leyendo();
    return texto === undefined || Math.abs(texto.scrollLeft - hoja * medidasDe(texto).paso) < 1.5;
  };

  /** Quien lee pasa a otra hoja. Antes se mide otra vez: la letra puede haber llegado después que el texto. */
  const pasar = (aCual: () => number): void => {
    medir();
    const texto = leyendo();
    if (texto === undefined) return;
    ir(texto, aCual());
    lugar = hoja === 0 ? null : lugarDe(texto);
  };
  atras.addEventListener('click', () => {
    pasar(() => hoja - 1);
  });
  sigue.addEventListener('click', () => {
    pasar(() => (hoja === hojas - 1 ? 0 : hoja + 1));
  });
  // El navegador también mueve el texto por su cuenta, y lo deja entre dos hojas: al buscar una palabra en la página, o
  // cuando un lector de pantalla llega a otro párrafo. Lo mueve porque aquello no se veía, así que está al menos en la
  // hoja de al lado. Si han cambiado las medidas, no es eso: se ha girado el teléfono y aún no se ha vuelto a medir.
  raiz.addEventListener(
    'scroll',
    ({ target }) => {
      const texto = leyendo();
      if (texto === undefined || target !== texto || enSuHoja() || repartoDe(texto) !== reparto) return;
      const corridas = texto.scrollLeft / medidasDe(texto).paso - hoja;
      const cual = hoja + Math.sign(corridas) * Math.max(1, Math.round(Math.abs(corridas)));
      pasar(() => cual);
    },
    { capture: true },
  );

  /** Se sigue por aquello a lo que se ha ido, y no por el principio de su hoja: al girar el teléfono caerían en dos. */
  const irA = (dentro: HTMLElement): void => {
    const texto = leyendo();
    const [suya] = letrasDe(dentro, ({ width }) => width > 0);
    if (texto === undefined || suya === undefined) return;
    ir(texto, hojaDe(texto, tramoDe(suya.letra)) ?? hoja);
    lugar = { primera: suya.letra, masAbajo: suya.letra, ancho: anchoDe(texto) };
  };

  const olvidar = (): void => {
    lugar = null;
    if (medido !== undefined) medido.scrollLeft = 0;
  };

  /** Lo que tiene el foco. También mientras el libro se lo quita y se lo devuelve, al cambiar la lámina de sitio. */
  let enfocado: EventTarget | null = null;
  raiz.addEventListener('focusout', () => {
    // El libro lo devuelve en el acto. Si un instante después no ha vuelto, es que se ha ido a otra parte.
    setTimeout(() => {
      enfocado = document.activeElement;
    });
  });
  // Al llegar con el tabulador a algo de otra hoja, el navegador se queda entre dos. Lo que se toca con el ratón ya se
  // ve, y moverlo entonces sería quitárselo de debajo. Si el foco vuelve a lo que ya lo tenía, porque el libro se ha
  // rehecho o se ha cambiado de ventana, nadie ha ido a ninguna parte y se sigue en la misma hoja. Y una fuente que se
  // abre no está en ninguna.
  raiz.addEventListener('focusin', ({ target }) => {
    const yaLoTenia = target === enfocado;
    enfocado = target;
    const texto = leyendo();
    if (!(target instanceof HTMLElement) || texto === undefined) return;
    if (target === texto || !texto.contains(target) || texto.contains(target.closest('[popover]'))) return;
    if (!enSuHoja()) ir(texto, hoja);
    if (!yaLoTenia && ![...target.getClientRects()].some(enLaHoja(texto))) irA(target);
  });

  return { medir, enSuHoja, irA, olvidar };
}
