/**
 * `<diseccion-viva>`: el programa impreso, que se toca. Tocar un trozo abre a su lado el papelito que lo
 * explica y señala en el programa las piezas con las que está unido. Los números de un recorrido hacen lo
 * mismo paso a paso.
 *
 * Todo lo que enseña está ya escrito en la página, y aquí solo se abre y se cierra. Sin JavaScript, los
 * papelitos se leen seguidos debajo del programa.
 */
import type { Caja } from '../editorial/cliente/colocar.ts';
import { dondeCae } from './donde-cae.ts';

const MARGEN = 8;
const SEPARACION = 6;

interface Abierto {
  readonly nota: HTMLElement;
  readonly pieza: string;
  /** El número del recorrido que lo ha abierto, si ha sido uno. */
  readonly parada: HTMLElement | null;
  /** Deja de mirar la ventana al cerrarse. */
  readonly fin: AbortController;
}

const elemento = (blanco: EventTarget | null): Element | null => (blanco instanceof Element ? blanco : null);

const rem = (cuantos: number): number =>
  cuantos * Number.parseFloat(getComputedStyle(document.documentElement).fontSize);

/** Lo que abarcan juntos varios elementos. */
function cajaDe(elementos: readonly Element[]): Caja {
  const cajas = elementos.flatMap((uno) => [...uno.getClientRects()]).filter(({ width }) => width > 0);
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
    const ancla = decodeURIComponent(location.hash.slice(1));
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
      const queEs = nota?.querySelector('[data-que-es]')?.id;
      if (queEs !== undefined && queEs !== '') trozo.setAttribute('aria-describedby', queEs);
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

  #abrir(nota: HTMLElement, parada: HTMLElement | null = null): void {
    this.#cerrar();
    const pieza = nota.dataset['nota'] ?? '';
    const trozo = this.#trozoDe(pieza);
    const fin = new AbortController();
    this.#abierto = { nota, pieza, parada, fin };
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
    let cuadro = 0;
    const seguir = ({ target }: Event): void => {
      // Leer el papelito hasta el final no lo cambia de sitio.
      if (target === nota) return;
      cancelAnimationFrame(cuadro);
      cuadro = requestAnimationFrame(() => {
        this.#colocar(false);
      });
    };
    addEventListener('scroll', seguir, { capture: true, passive: true, signal: fin.signal });
    addEventListener('resize', seguir, { signal: fin.signal });
    document.addEventListener(
      'click',
      ({ target }) => {
        // Una ficha del libro abierta desde el papelito es parte de su lectura.
        const donde = elemento(target);
        if (donde !== null && !this.contains(donde) && donde.closest('[popover]') === null) this.#cerrar();
      },
      { signal: fin.signal },
    );
  }

  #cerrar(): void {
    const abierto = this.#abierto;
    if (abierto === null) return;
    this.#abierto = null;
    const { nota, pieza, parada, fin } = abierto;
    const teniaFoco = nota.contains(document.activeElement);
    fin.abort();
    if (nota.matches(':popover-open')) nota.hidePopover();
    nota.popover = null;
    nota.removeAttribute('style');
    this.#alcanzable(nota, false);
    for (const marca of ['data-elegida', 'data-unida', 'data-mirada']) this.#marcar(marca, []);
    const trozo = this.#trozoDe(pieza);
    trozo?.setAttribute('aria-selected', 'false');
    parada?.removeAttribute('aria-current');
    if (teniaFoco) (parada ?? trozo)?.focus({ preventScroll: true });
  }

  /** Deja la marca puesta en esas piezas y en ninguna más. */
  #marcar(marca: string, piezas: readonly string[]): void {
    for (const uno of this.querySelectorAll<HTMLElement>('[data-pieza]')) {
      uno.toggleAttribute(marca, piezas.includes(uno.dataset['pieza'] ?? ''));
    }
  }

  #colocar(desplazar: boolean): void {
    if (this.#abierto === null) return;
    const { nota, pieza } = this.#abierto;
    const { width, bottom, top } = this.getBoundingClientRect();
    if (bottom < 0 || top > innerHeight) {
      this.#cerrar();
      return;
    }
    const reserva = Number.parseFloat(getComputedStyle(document.documentElement).scrollPaddingTop);
    const leidoHasta = nota.scrollTop;
    nota.style.width = `${Math.min(width, rem(36), document.documentElement.clientWidth - 2 * MARGEN)}px`;
    nota.style.maxHeight = 'none';
    const { width: anchoPreferido, height: altoNatural } = nota.getBoundingClientRect();
    const sitio = dondeCae(
      { bloque: cajaDe([this]), pieza: cajaDe(this.#marcasDe(pieza)) },
      {
        ventana: { ancho: document.documentElement.clientWidth, alto: innerHeight },
        reservaArriba: Number.isFinite(reserva) ? reserva : 0,
        margen: MARGEN,
        separacion: SEPARACION,
      },
      { anchoPreferido, altoNatural, altoMinimo: rem(12) },
      { desplazar },
    );
    if (sitio.modo === 'desplazar') {
      scrollBy({ top: sitio.delta, behavior: 'instant' });
      this.#colocar(false);
      return;
    }
    nota.dataset['modo'] = sitio.modo;
    nota.style.left = `${sitio.x}px`;
    nota.style.top = `${sitio.y}px`;
    nota.style.maxHeight = `${sitio.altoMaximo}px`;
    nota.scrollTop = leidoHasta;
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
      this.#irA(enlace.dataset['ir'] ?? '');
    } else if (parada !== null) {
      evento.preventDefault();
      this.#parar(parada);
    } else if (donde.closest('.papelito') === null) {
      // Quien está seleccionando código para copiarlo no ha tocado ninguna pieza.
      if (getSelection()?.isCollapsed === false) return;
      this.#alternar(donde.closest<HTMLElement>('[data-pieza]')?.dataset['pieza']);
    }
  }

  /** Tocar una pieza la abre, y tocarla otra vez la cierra, como tocar donde no hay ninguna. */
  #alternar(pieza: string | undefined): void {
    const yaEstaba = this.#abierto?.pieza === pieza && this.#abierto?.parada === null;
    const nota = pieza === undefined || yaEstaba ? undefined : this.#notaDe(pieza);
    if (nota === undefined) this.#cerrar();
    else this.#abrir(nota);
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
    else this.#abrir(nota, parada);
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
      ArrowLeft: trozo.parentElement?.closest<HTMLElement>('.trozo:not([data-repetida])'),
      ArrowRight: trozo.querySelector<HTMLElement>('.trozo:not([data-repetida])'),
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
