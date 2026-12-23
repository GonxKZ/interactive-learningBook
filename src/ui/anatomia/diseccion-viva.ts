/**
 * `<diseccion-viva>`: el programa impreso, que se toca. Tocar un trozo abre a su lado el papelito que lo
 * explica y señala en el programa las piezas con las que está unido. Los números de un recorrido hacen lo
 * mismo paso a paso.
 *
 * Todo lo que enseña está ya escrito en la página, y aquí solo se abre y se cierra. Sin JavaScript, los
 * papelitos se leen seguidos debajo del programa.
 */
import type { Caja } from '../editorial/cliente/colocar.ts';
import { ponerVuelta } from '../libro/vuelta.ts';
import type { Vuelta } from '../libro/vuelta.ts';
import { anclaDe } from './ancla.ts';
import { dondeCae } from './donde-cae.ts';

const MARGEN = 8;
const SEPARACION = 6;
/** En `rem`: lo que mide de ancho una nota de una columna, y desde cuánto y hasta cuánto se abre en dos. */
const UNA_COLUMNA = 36;
const DOS_COLUMNAS = { desde: 42, hasta: 64 };

/** Desde dónde se abre un papelito. */
interface Origen {
  readonly parada?: HTMLElement | null;
  readonly tocado?: HTMLElement | undefined;
  /** Dónde se ha tocado, en horizontal: una pieza puede ocupar dos hojas del libro. */
  readonly toque?: number | undefined;
}

interface Abierto {
  readonly nota: HTMLElement;
  readonly texto: HTMLElement;
  readonly vuelta: Vuelta;
  readonly pieza: string;
  /** El trozo que se ha tocado, o el primero de la pieza si se ha llegado a ella de otra manera. */
  readonly trozo: HTMLElement | undefined;
  /** El número del recorrido que lo ha abierto, si ha sido uno. */
  readonly parada: HTMLElement | null;
  readonly toque: number | undefined;
  /** Deja de mirar la ventana al cerrarse. */
  readonly fin: AbortController;
}

const elemento = (blanco: EventTarget | null): Element | null => (blanco instanceof Element ? blanco : null);

const rem = (cuantos: number): number =>
  cuantos * Number.parseFloat(getComputedStyle(document.documentElement).fontSize);

/** El papelito esquiva como mucho esta parte del alto de la ventana. Con más, no le quedaría sitio. */
const ESQUIVA = 1 / 2;

/** El trozo que rodea a otro. En `f(x)`, desde la `x` se sale a la llamada. */
const alrededor = (trozo: HTMLElement | undefined): HTMLElement | null =>
  trozo?.parentElement?.closest<HTMLElement>('.trozo') ?? null;

const estaEn = ({ left, right }: DOMRect, x: number): boolean => left <= x && x <= right;

/** Lo que abarcan juntos varios elementos en una hoja, o `null` si no tienen nada en ella. */
function cajaDe(elementos: readonly Element[], hoja: DOMRect): Caja | null {
  const cajas = elementos
    .flatMap((uno) => [...uno.getClientRects()])
    .filter(({ left, width }) => width > 0 && estaEn(hoja, left + width / 2));
  if (cajas.length === 0) return null;
  return {
    izquierda: Math.min(...cajas.map(({ left }) => left)),
    derecha: Math.max(...cajas.map(({ right }) => right)),
    arriba: Math.min(...cajas.map(({ top }) => top)),
    abajo: Math.max(...cajas.map(({ bottom }) => bottom)),
  };
}

export class DiseccionViva extends HTMLElement {
  #abierto: Abierto | null = null;
  #fin: AbortController | null = null;
  readonly #vueltas = new WeakMap<HTMLElement, Vuelta>();
  /** Las piezas en el orden en que se leen, cada una una vez. */
  #orden: readonly HTMLElement[] = [];

  connectedCallback(): void {
    this.#fin?.abort();
    this.#fin = new AbortController();
    document.documentElement.dataset['js'] ??= '';
    this.#plantarArbol();
    for (const nota of this.#notas()) this.#alcanzable(nota, false);
    this.#escuchar(this.#fin.signal);
    const pedida = this.#notaDelAncla();
    if (pedida !== undefined) this.#abrir(pedida);
  }

  disconnectedCallback(): void {
    this.#cerrar();
    this.#fin?.abort();
    this.#fin = null;
  }

  // — Lo que hay en la página ——————————————————————————————————————————————————————————————

  #notas(): readonly HTMLElement[] {
    return [...this.querySelectorAll<HTMLElement>('.papelito')];
  }

  #notaDe(pieza: string): HTMLElement | undefined {
    return this.#notas().find(({ dataset }) => dataset['nota'] === pieza && dataset['paso'] === undefined);
  }

  /** Los trozos y la llave de una pieza: `x` puede salir cuatro veces. */
  #marcasDe(pieza: string): readonly HTMLElement[] {
    return [...this.querySelectorAll<HTMLElement>('[data-pieza]')].filter(
      ({ dataset }) => dataset['pieza'] === pieza,
    );
  }

  #trozoDe(pieza: string): HTMLElement | undefined {
    return this.#orden.find(({ dataset }) => dataset['pieza'] === pieza);
  }

  /** En su propia página, `#bucle/while` lleva a esa pieza. Dentro de un capítulo, el ancla es otra. */
  #notaDelAncla(): HTMLElement | undefined {
    const ancla = anclaDe(location.hash);
    if (ancla === '') return undefined;
    const enSuPagina = this.dataset['modo'] === 'pagina' ? this.#notaDe(ancla) : undefined;
    return enSuPagina ?? this.#notas().find(({ id }) => id === ancla);
  }

  /** Un programa es un árbol de piezas, y así lo anuncia un lector de pantalla y se recorre con las flechas. */
  #plantarArbol(): void {
    const programa = this.querySelector<HTMLElement>('.diseccion__texto > code');
    programa?.setAttribute('role', 'tree');
    this.#orden = [...this.querySelectorAll<HTMLElement>('.trozo:not([data-repetida])')];
    for (const trozo of this.#orden) {
      const nota = this.#notaDe(trozo.dataset['pieza'] ?? '');
      trozo.setAttribute('role', 'treeitem');
      trozo.setAttribute('aria-selected', 'false');
      // Su nombre y su código: quien maneja la página por voz dice lo que ve escrito.
      const nombre = nota?.querySelector('[data-nombre]')?.textContent.trim() ?? '';
      const codigo = trozo.textContent.trim().replace(/\s+/gu, ' ');
      trozo.setAttribute('aria-label', nombre.includes(codigo) ? nombre : `${nombre}: ${codigo}`);
      const queEs = nota?.querySelector('[data-que-es]')?.id ?? '';
      // La que empieza a mitad de una línea y acaba en otra está escrita en varios trozos. El nombre lleva el que se
      // toca, y el resto se oye detrás, antes de lo que es.
      const sigue = this.#marcasDe(trozo.dataset['pieza'] ?? '').filter(({ dataset }) => 'sigue' in dataset);
      if (queEs !== '') {
        for (const [i, trozoQueSigue] of sigue.entries())
          trozoQueSigue.id = `${queEs}-sigue-${String(i + 1)}`;
        trozo.setAttribute('aria-describedby', [...sigue.map(({ id }) => id), queEs].join(' '));
      }
      if (trozo.dataset['conPartes'] !== undefined) trozo.firstElementChild?.setAttribute('role', 'group');
      trozo.tabIndex = -1;
    }
    this.#llevarTabulador(this.#orden[0]);
  }

  /** El programa entero es una sola parada del tabulador. */
  #llevarTabulador(trozo: HTMLElement | undefined): void {
    if (trozo === undefined) return;
    for (const uno of this.#orden) uno.tabIndex = uno === trozo ? 0 : -1;
  }

  /** Lo que está en un papelito cerrado no recibe el foco. */
  #alcanzable(nota: HTMLElement, si: boolean): void {
    for (const uno of nota.querySelectorAll<HTMLElement>('a, button')) uno.tabIndex = si ? 0 : -1;
  }

  // — Abrir y cerrar ———————————————————————————————————————————————————————————————————————

  #abrir(nota: HTMLElement, { parada = null, tocado, toque }: Origen = {}): void {
    this.#cerrar();
    const pieza = nota.dataset['nota'] ?? '';
    const trozo = this.#trozoDe(pieza);
    const texto = nota.querySelector<HTMLElement>('.papelito__texto');
    if (texto === null) return;
    const fin = new AbortController();
    const vuelta = this.#vueltaDe(nota, texto);
    this.#abierto = { nota, texto, vuelta, pieza, trozo: tocado ?? trozo, parada, toque, fin };
    this.#decirDonde(nota, fin.signal);
    nota.popover = 'manual';
    const desde = parada ?? trozo;
    nota.showPopover(desde === undefined ? {} : { source: desde });
    this.#alcanzable(nota, true);

    this.#marcar('data-elegida', [pieza]);
    const unidas = [...nota.querySelectorAll<HTMLElement>('[data-vinculo] [data-ir]')];
    this.#marcar(
      'data-unida',
      unidas.map(({ dataset }) => dataset['ir'] ?? ''),
    );
    trozo?.setAttribute('aria-selected', 'true');
    this.#llevarTabulador(trozo);
    parada?.setAttribute('aria-current', 'step');

    this.#colocar(this.closest('[data-libro]') === null);
    // Al llegar con el tabulador a un enlace que está a la vuelta, se pasa a donde está.
    texto.addEventListener(
      'focusin',
      ({ target }) => {
        if (target instanceof HTMLElement) vuelta.irA(target);
      },
      { signal: fin.signal },
    );
    let cuadro = 0;
    const seguir = ({ target }: Event): void => {
      // Pasar a la columna siguiente no lo cambia de sitio.
      if (target === texto) return;
      cancelAnimationFrame(cuadro);
      cuadro = requestAnimationFrame(() => {
        this.#colocar(false);
      });
    };
    addEventListener('scroll', seguir, { capture: true, passive: true, signal: fin.signal });
    addEventListener(
      'resize',
      (evento) => {
        // Donde se tocó ya no es el mismo sitio.
        if (this.#abierto !== null) this.#abierto = { ...this.#abierto, toque: undefined };
        seguir(evento);
      },
      { signal: fin.signal },
    );
    // Al girar el teléfono, la pieza puede haber caído en otra hoja: su papelito no se queda aquí sin ella.
    this.closest('[data-libro]')?.addEventListener(
      'libro:pagina-quieta',
      () => {
        const marcas = parada === null ? this.#marcasDe(pieza) : [parada];
        if (cajaDe(marcas, this.#aLaVista()) === null) this.#cerrar();
        else this.#colocar(false);
      },
      { signal: fin.signal },
    );
    document.addEventListener(
      'click',
      ({ target }) => {
        // Una ficha del libro abierta desde el papelito es parte de su lectura.
        const donde = elemento(target);
        // El enlace por el que se ha salido de otra pieza ya no está en la página.
        if (donde === null || !donde.isConnected || this.contains(donde)) return;
        if (donde.closest('[popover]') === null) this.#cerrar();
      },
      { signal: fin.signal },
    );
  }

  #cerrar(): void {
    const abierto = this.#abierto;
    if (abierto === null) return;
    this.#abierto = null;
    const { nota, texto, pieza, parada, fin } = abierto;
    const teniaFoco = nota.contains(document.activeElement);
    fin.abort();
    if (nota.matches(':popover-open')) nota.hidePopover();
    nota.popover = null;
    nota.removeAttribute('style');
    texto.scrollLeft = 0;
    texto.classList.remove('a-la-vuelta');
    this.#alcanzable(nota, false);
    for (const marca of ['data-elegida', 'data-unida', 'data-mirada']) this.#marcar(marca, []);
    const trozo = this.#trozoDe(pieza);
    trozo?.setAttribute('aria-selected', 'false');
    parada?.removeAttribute('aria-current');
    if (teniaFoco) (parada ?? trozo)?.focus({ preventScroll: true });
  }

  /** La palabra «sigue» de una nota, que se escribe la primera vez que se abre. */
  #vueltaDe(nota: HTMLElement, texto: HTMLElement): Vuelta {
    texto.classList.add('a-la-vuelta');
    const hecha = this.#vueltas.get(nota);
    if (hecha !== undefined) return hecha;
    const boton = document.createElement('button');
    boton.type = 'button';
    boton.className = 'vuelta';
    boton.hidden = true;
    nota.append(boton);
    const vuelta = ponerVuelta(nota, boton, () => texto);
    this.#vueltas.set(nota, vuelta);
    return vuelta;
  }

  /** Dice junto al nombre qué pieza rodea a esta donde se ha tocado, y al cerrarlo lo deja como estaba. */
  #decirDonde(nota: HTMLElement, signal: AbortSignal): void {
    const sitio = nota.querySelector<HTMLElement>('[data-dentro]');
    if (sitio === null) return;
    const { hidden } = sitio;
    const escrito = [...sitio.childNodes];
    signal.addEventListener('abort', () => {
      sitio.hidden = hidden;
      sitio.replaceChildren(...escrito);
    });
    const pieza = alrededor(this.#abierto?.trozo)?.dataset['pieza'];
    const fuera = this.#notaDe(pieza ?? '');
    sitio.hidden = fuera === undefined;
    if (pieza === undefined || fuera === undefined) return;
    const enlace = document.createElement('a');
    enlace.href = `#${fuera.id}`;
    enlace.dataset['ir'] = pieza;
    enlace.append(...(fuera.querySelector('[data-nombre]')?.cloneNode(true).childNodes ?? []));
    sitio.replaceChildren('dentro de ', enlace);
  }

  /** Deja la marca puesta en esas piezas y en ninguna más. */
  #marcar(marca: string, piezas: readonly string[]): void {
    for (const uno of this.querySelectorAll<HTMLElement>('[data-pieza]')) {
      uno.toggleAttribute(marca, piezas.includes(uno.dataset['pieza'] ?? ''));
    }
  }

  /** Lo que se ve del libro. Fuera de él, la ventana. */
  #aLaVista(): DOMRect {
    const paginas = this.closest('[data-libro]')?.querySelector('.hojas > .paginas');
    return paginas?.getBoundingClientRect() ?? new DOMRect(0, 0, innerWidth, innerHeight);
  }

  /** La hoja en la que se abre el papelito: un programa más alto que una página ocupa varias. */
  #hojaDe({ trozo, parada, toque }: Abierto): DOMRect {
    const vista = this.#aLaVista();
    const hojas = [...this.getClientRects()].filter(
      ({ left, width }) => width > 0 && estaEn(vista, left + width / 2),
    );
    const conAlgoDe = (uno: Element | null | undefined): DOMRect | undefined =>
      hojas.find((hoja) => uno !== null && uno !== undefined && cajaDe([uno], hoja) !== null);
    return (
      hojas.find((hoja) => toque !== undefined && estaEn(hoja, toque)) ??
      conAlgoDe(trozo) ??
      conAlgoDe(parada) ??
      hojas[0] ??
      this.getBoundingClientRect()
    );
  }

  /**
   * Lo que el papelito no puede tapar: todas las apariciones de la pieza. Si salen por todo el programa, la que
   * se ha tocado. Y si esa es más alta que la ventana, el principio de lo que se ve de ella.
   */
  #sinTapar({ pieza, trozo, parada }: Abierto, hoja: DOMRect, desde: number): Caja | null {
    const tope = innerHeight * ESQUIVA;
    const cabe = ({ arriba, abajo }: Caja): boolean => abajo - arriba <= tope;
    // La pieza de un paso puede estar en otra hoja: entonces se esquiva el número que se ha tocado.
    const todas = cajaDe(this.#marcasDe(pieza), hoja) ?? (parada === null ? null : cajaDe([parada], hoja));
    if (todas === null || cabe(todas) || trozo === undefined) return todas;
    const suya = cajaDe([trozo], hoja) ?? todas;
    if (cabe(suya)) return suya;
    const arriba = Math.max(suya.arriba, desde);
    return { ...suya, arriba, abajo: Math.min(suya.abajo, arriba + tope) };
  }

  #colocar(desplazar: boolean): void {
    if (this.#abierto === null) return;
    const { nota, texto, vuelta } = this.#abierto;
    const hoja = this.#hojaDe(this.#abierto);
    const { width, bottom, top, left, right } = hoja;
    if (bottom < 0 || top > innerHeight) {
      this.#cerrar();
      return;
    }
    const reserva = Number.parseFloat(getComputedStyle(document.documentElement).scrollPaddingTop);
    const reservaArriba = Number.isFinite(reserva) ? reserva : 0;
    const ventana = { ancho: document.documentElement.clientWidth, alto: innerHeight };
    const bloque = { izquierda: left, derecha: right, arriba: top, abajo: bottom };
    const pieza = this.#sinTapar(this.#abierto, hoja, reservaArriba + MARGEN) ?? bloque;
    const anchoAntes = texto.clientWidth;
    const leido = texto.scrollLeft;
    /** Dónde caería con ese número de columnas y si así cabe todo. */
    const probar = (columnas: 1 | 2, ancho: number) => {
      nota.dataset['columnas'] = String(columnas);
      nota.toggleAttribute('data-sigue', false);
      nota.style.width = `${ancho}px`;
      nota.style.setProperty('--alto', 'none');
      // Se está desplegando, y lo que ocupa girada en la ventana no es lo que mide. Va redondeado, y de ahí el píxel: es
      // para el texto, que si le falta medio sigue a la vuelta sin necesidad.
      const alto = nota.offsetHeight;
      const altoNatural = alto + 1;
      const sitio = dondeCae(
        { bloque, pieza },
        { ventana, reservaArriba, margen: MARGEN, separacion: SEPARACION },
        { anchoPreferido: ancho, altoNatural, altoMinimo: rem(12) },
        { desplazar },
      );
      const borde = alto - texto.offsetHeight;
      return { sitio, borde, cabe: sitio.modo !== 'desplazar' && sitio.altoMaximo >= altoNatural };
    };
    const libre = ventana.ancho - 2 * MARGEN;
    let prueba = probar(1, Math.min(width, rem(UNA_COLUMNA), libre));
    if (prueba.sitio.modo !== 'desplazar' && !prueba.cabe && libre >= rem(DOS_COLUMNAS.desde)) {
      prueba = probar(2, Math.min(rem(DOS_COLUMNAS.hasta), libre));
    }
    const { sitio, borde } = prueba;
    if (sitio.modo === 'desplazar') {
      scrollBy({ top: sitio.delta, behavior: 'instant' });
      this.#colocar(false);
      return;
    }
    nota.dataset['modo'] = sitio.modo;
    nota.style.left = `${sitio.x}px`;
    nota.style.top = `${sitio.y}px`;
    nota.style.setProperty('--alto', `${sitio.altoMaximo - borde}px`);
    texto.scrollLeft = texto.clientWidth === anchoAntes ? leido : 0;
    vuelta.medir();
  }

  // — Tocar, señalar y escribir ————————————————————————————————————————————————————————————

  #escuchar(signal: AbortSignal): void {
    this.addEventListener(
      'click',
      (evento) => {
        this.#tocar(evento);
      },
      { signal },
    );
    this.addEventListener(
      'keydown',
      (evento) => {
        if (evento.defaultPrevented || evento.ctrlKey || evento.altKey || evento.metaKey) return;
        if (this.#teclear(evento.key, elemento(evento.target))) evento.preventDefault();
      },
      { signal },
    );
    // Al pasar por un vínculo del papelito, se ve en el programa a qué pieza lleva.
    const mirar = ({ target }: Event): void => {
      const enlace = elemento(target)?.closest<HTMLElement>('[data-ir]');
      this.#marcar(
        'data-mirada',
        enlace === null || enlace === undefined ? [] : [enlace.dataset['ir'] ?? ''],
      );
    };
    this.addEventListener('pointerover', mirar, { signal });
    this.addEventListener('focusin', mirar, { signal });
    const recoger = (): void => {
      this.#cerrar();
    };
    this.closest('[data-libro]')?.addEventListener('libro:antes-de-pasar', recoger, { signal });
    addEventListener('beforeprint', recoger, { signal });
  }

  #tocar(evento: MouseEvent): void {
    const donde = elemento(evento.target);
    if (donde === null) return;
    const enlace = donde.closest<HTMLElement>('[data-ir]');
    const parada = donde.closest<HTMLElement>('[data-parada]');
    if (enlace !== null) {
      evento.preventDefault();
      if (enlace.closest('[data-dentro]') === null) this.#irA(enlace.dataset['ir'] ?? '');
      else this.#salir();
    } else if (parada !== null) {
      evento.preventDefault();
      this.#parar(parada);
    } else if (donde.closest('.papelito') === null) {
      // Quien está seleccionando código para copiarlo no ha tocado ninguna pieza.
      if (getSelection()?.isCollapsed === false) return;
      const tocado = donde.closest<HTMLElement>('[data-pieza]');
      this.#alternar(tocado?.dataset['pieza'], {
        tocado: donde.closest<HTMLElement>('.trozo') ?? undefined,
        toque: evento.clientX,
      });
    }
  }

  /** Tocar una pieza la abre, y tocarla otra vez la cierra, como tocar donde no hay ninguna. */
  #alternar(pieza: string | undefined, origen: Origen = {}): void {
    const yaEstaba = this.#abierto?.pieza === pieza && this.#abierto?.parada === null;
    const nota = pieza === undefined || yaEstaba ? undefined : this.#notaDe(pieza);
    if (nota === undefined) this.#cerrar();
    else this.#abrir(nota, origen);
  }

  /** De una pieza a la que la rodea ahí mismo. */
  #salir(): void {
    const fuera = alrededor(this.#abierto?.trozo);
    const nota = this.#notaDe(fuera?.dataset['pieza'] ?? '');
    if (fuera === null || nota === undefined) return;
    this.#abrir(nota, { tocado: fuera, toque: this.#abierto?.toque });
    this.#trozoDe(fuera.dataset['pieza'] ?? '')?.focus({ preventScroll: true });
  }

  #irA(pieza: string): void {
    const nota = this.#notaDe(pieza);
    if (nota === undefined) return;
    this.#abrir(nota);
    this.#trozoDe(pieza)?.focus({ preventScroll: true });
  }

  #parar(parada: HTMLElement): void {
    const nota = parada.parentElement?.querySelector<HTMLElement>('.papelito') ?? null;
    if (nota === null || this.#abierto?.parada === parada) this.#cerrar();
    else this.#abrir(nota, { parada });
  }

  /** Verdadero si la tecla ha hecho algo aquí. */
  #teclear(tecla: string, donde: Element | null): boolean {
    if (tecla === 'Escape') {
      const habia = this.#abierto !== null;
      this.#cerrar();
      return habia;
    }
    const parada = donde?.closest<HTMLElement>('[data-parada]') ?? null;
    if (parada !== null) return this.#recorrer(tecla, parada);
    const trozo = donde?.closest<HTMLElement>('.trozo') ?? null;
    if (trozo === null) return false;
    if (tecla === 'Enter' || tecla === ' ') {
      this.#alternar(trozo.dataset['pieza']);
      return true;
    }
    return this.#andar(tecla, trozo);
  }

  /** Arriba y abajo siguen el orden de lectura; la izquierda sale a la que la contiene y la derecha entra. */
  #andar(tecla: string, trozo: HTMLElement): boolean {
    const lugar = this.#orden.indexOf(trozo);
    const destinos: Readonly<Record<string, HTMLElement | null | undefined>> = {
      ArrowDown: this.#orden[lugar + 1],
      ArrowUp: this.#orden[Math.max(0, lugar - 1)],
      ArrowLeft: this.#trozoDe(alrededor(trozo)?.dataset['pieza'] ?? ''),
      ArrowRight: this.#orden.find((uno) => alrededor(uno)?.dataset['pieza'] === trozo.dataset['pieza']),
      Home: this.#orden[0],
      End: this.#orden.at(-1),
    };
    if (!(tecla in destinos)) return false;
    const destino = destinos[tecla];
    if (destino === null || destino === undefined) return true;
    this.#llevarTabulador(destino);
    destino.focus();
    // Con un papelito abierto, va detrás del foco.
    const nota = this.#abierto === null ? undefined : this.#notaDe(destino.dataset['pieza'] ?? '');
    if (nota !== undefined) this.#abrir(nota);
    return true;
  }

  #recorrer(tecla: string, parada: HTMLElement): boolean {
    const paradas = [...(parada.closest('ol')?.querySelectorAll<HTMLElement>('[data-parada]') ?? [])];
    const paso = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[tecla];
    if (paso === undefined) return false;
    const otra = paradas[paradas.indexOf(parada) + paso];
    if (otra === undefined) return true;
    otra.focus({ preventScroll: true });
    this.#parar(otra);
    return true;
  }
}

if (customElements.get('diseccion-viva') === undefined) {
  customElements.define('diseccion-viva', DiseccionViva);
}
