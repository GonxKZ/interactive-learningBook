/**
 * Cuándo hay que volver a repartir el libro en páginas: solo si algo ha cambiado de sitio. Un simulador reescribe su
 * dibujo en cada paso, y si mide lo mismo, el resto del capítulo no se mueve.
 *
 * Lo que mide cada bloque lo cuenta un `ResizeObserver`, que llega cuando el navegador ya ha colocado la página. Así no
 * hay que obligarle a colocarla otra vez para preguntar.
 */

/** Lo que dice o depende de una página: si se reescribe, hay que volver a mirar, aunque todo mida lo mismo. */
const CITAS = '[data-pagina-de], .ed-f';

/** Las cajas de un bloque, dónde empieza y dónde acaba, desde el principio del capítulo. */
type Sitio = readonly number[];

export interface Vigia {
  /** El libro se acaba de repartir, y lo que hay es lo que vale. Solo mira. */
  readonly repartido: (destinos: readonly Element[]) => void;
  /** Lo que se escriba dentro, como las cifras de página, no cuenta como un cambio del texto. */
  readonly sinContar: (escribir: () => void) => void;
  /** Si algo se ha movido y todavía no se ha repartido: lo que se vea estos fotogramas aún no está en su sitio. */
  readonly hayMovidos: () => boolean;
}

export function vigilar(
  paginas: HTMLElement,
  paginaDe: (elemento: Element) => number | null,
  alMoverse: () => void,
): Vigia {
  let sitios: ReadonlyMap<Element, Sitio> = new Map();
  let destinos: readonly Element[] = [];
  let caian = '';
  const vigilados = new WeakSet<Element>();
  /** Lo que no tiene caja propia: si le nace un bloque, es uno más del capítulo. */
  const envoltorios = new WeakSet<Node>([paginas]);

  function sitioDe(bloque: Element): Sitio {
    const cajas = bloque.getClientRects();
    const [primera, ultima] = [cajas[0], cajas[cajas.length - 1]];
    if (primera === undefined || ultima === undefined) return [];
    const { left, top } = paginas.getBoundingClientRect();
    const [x, y] = [paginas.scrollLeft - left, paginas.scrollTop - top];
    return [
      cajas.length,
      primera.left + x,
      primera.right + x,
      primera.top + y,
      ultima.left + x,
      ultima.bottom + y,
    ];
  }
  function seHaMovido(bloque: Element): boolean {
    const [antes, ahora] = [sitios.get(bloque) ?? [], sitioDe(bloque)];
    return antes.length !== ahora.length || ahora.some((n, i) => Math.abs(n - (antes[i] ?? 0)) > 0.5);
  }

  /** Las páginas en las que caen las llamadas a nota y los apartados del índice. */
  const dondeCaen = (): string =>
    [...paginas.querySelectorAll('.ed-f:not([data-caja] *)'), ...destinos]
      .map((uno) => paginaDe(uno) ?? '')
      .join(' ');

  /** El propio bloque, o los de dentro si solo los envuelve. */
  function conCaja(elemento: Element): readonly Element[] {
    if (getComputedStyle(elemento).display !== 'contents') return [elemento];
    envoltorios.add(elemento);
    return [...elemento.children].flatMap(conCaja);
  }

  /** Los que miden otra cosa que al repartir. Si algo crece poco a poco, se reparte una vez, cuando ya no se mueve. */
  const movidos = new Set<Element>();
  let espera = 0;
  const tamanos = new ResizeObserver((cambios) => {
    for (const { target } of cambios) if (seHaMovido(target)) movidos.add(target);
    if (movidos.size === 0) return;
    cancelAnimationFrame(espera);
    espera = requestAnimationFrame(() => {
      espera = requestAnimationFrame(() => {
        const siguen = [...movidos].some(seHaMovido);
        movidos.clear();
        if (siguen) alMoverse();
      });
    });
  });

  const citado = (nodo: Node): boolean =>
    nodo instanceof Element && (nodo.matches(CITAS) || nodo.querySelector(CITAS) !== null);
  const mirarCambios = (cambios: readonly MutationRecord[]): void => {
    if (
      destinos.some(({ isConnected }) => !isConnected) ||
      cambios.some(({ type, target, addedNodes, removedNodes }) =>
        type === 'attributes'
          ? citado(target)
          : envoltorios.has(target) || [...addedNodes, ...removedNodes].some(citado),
      )
    )
      alMoverse();
  };
  const reescritos = new MutationObserver(mirarCambios);
  reescritos.observe(paginas, {
    subtree: true,
    childList: true,
    attributes: true,
    attributeFilter: ['open', 'hidden', 'data-apostado', 'data-levantada'],
  });

  /** Una letra nueva puede pasar una llamada a la página de al lado sin que su párrafo cambie de tamaño. */
  function alLlegarLetras(): void {
    requestAnimationFrame(() => {
      if (dondeCaen() !== caian) alMoverse();
    });
  }
  void document.fonts.ready.then(alLlegarLetras);
  // Y las que se piden después, al llegar a la primera cursiva o a la primera fórmula.
  document.fonts.addEventListener('loadingdone', alLlegarLetras);

  return {
    hayMovidos: () => movidos.size > 0,
    sinContar(escribir) {
      mirarCambios(reescritos.takeRecords());
      escribir();
      reescritos.takeRecords();
    },
    repartido(cuales) {
      destinos = cuales;
      cancelAnimationFrame(espera);
      movidos.clear();
      const bloques = [...paginas.children].flatMap(conCaja);
      sitios = new Map(bloques.map((bloque) => [bloque, sitioDe(bloque)]));
      caian = dondeCaen();
      reescritos.takeRecords();
      for (const bloque of bloques) {
        if (vigilados.has(bloque)) continue;
        vigilados.add(bloque);
        tamanos.observe(bloque, { box: 'border-box' });
      }
    },
  };
}
