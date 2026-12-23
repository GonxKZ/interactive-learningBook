/**
 * El vocabulario, en marcha. Al tocar una palabra sale del libro una lámina suelta con ella y las suyas,
 * recortadas en papel, puestas en sus estratos y unidas por hilos. Las que se ven en la página viajan a la
 * lámina. La palabra elegida va en la dirección, así que se puede enlazar y se vuelve con «atrás».
 */
import { crearRed } from '#dominio/ontologia/red.ts';
import type { Red } from '#dominio/ontologia/red.ts';
import { prefiereMenosMovimiento } from '#ui/movimiento/movil.ts';
import { vistasDe } from './alrededor.ts';
import { cuelga, desenredar, trazar } from './hilos.ts';
import type { Caja } from './hilos.ts';

interface Palabra {
  readonly sitio: HTMLElement;
  readonly enlace: HTMLAnchorElement;
}

/** La lámina suelta y sus partes. */
interface Lamina {
  readonly hoja: HTMLDialogElement;
  readonly corte: Element;
  readonly capas: Element;
  readonly aviso: Element;
  readonly hilos: Element;
}

const SVG = 'http://www.w3.org/2000/svg';
const NUDOS = ['data-nudo-arriba', 'data-nudo-abajo'] as const;
const ANCLA = '#palabra-';
const PASOS = 'palabrasMiradas';

class Estratos extends HTMLElement {
  #red: Red = crearRed([]);
  /** Las de la página y las de la lámina, que son copias suyas. */
  readonly #enPagina = new Map<string, Palabra>();
  readonly #enLamina = new Map<string, Palabra>();
  #lamina: Lamina | null = null;
  /** Para qué tamaño está puesta la lámina: si cambia, se vuelven a elegir las que caben. */
  #medida = '';
  #centro: string | null = null;
  /** La que se tocó en la página: a ella vuelve el foco al devolver la lámina. */
  #tocada: string | null = null;
  /** La página que hay debajo, para cuando se ha llegado con la lámina ya puesta y no se puede ir hacia atrás. */
  #debajo = '';
  readonly #medidor = new ResizeObserver(() => {
    if (this.#centro === null || this.#lamina === null || medidaDe(this.#lamina.corte) === this.#medida)
      return;
    const conFoco = this.#enfocada();
    this.#componer(this.#centro);
    this.#tender(false);
    if (conFoco !== undefined) this.#enLamina.get(conFoco)?.enlace.focus();
  });
  readonly #alVolver = (suceso: PopStateEvent): void => {
    const pedida = this.#pedida();
    if (pedida === null && this.#centro === null) return;
    // El libro ya está en su página: si también atendiera esto, pasaría hojas debajo de la lámina.
    suceso.stopImmediatePropagation();
    this.#mirar(pedida, true);
  };
  /** El libro apunta en la dirección la página que enseña. Mientras la lámina está fuera, manda la palabra. */
  readonly #alReescribir = ({ navigationType }: NavigationCurrentEntryChangeEvent): void => {
    if (navigationType === 'replace') this.#sujetarDireccion();
  };

  connectedCallback(): void {
    if (this.#enPagina.size === 0) this.#preparar();
    addEventListener('popstate', this.#alVolver, { capture: true });
    if ('navigation' in window) navigation.addEventListener('currententrychange', this.#alReescribir);
    const pedida = this.#pedida(this.dataset['pedida']);
    delete this.dataset['pedida'];
    if (pedida === null) return;
    this.#tocada = pedida;
    this.#debajo = location.pathname + location.search;
    this.#mirar(pedida, false);
    this.#sujetarDireccion();
  }

  disconnectedCallback(): void {
    removeEventListener('popstate', this.#alVolver, { capture: true });
    if ('navigation' in window) navigation.removeEventListener('currententrychange', this.#alReescribir);
    this.#medidor.disconnect();
  }

  #preparar(): void {
    for (const enlace of this.querySelectorAll<HTMLAnchorElement>('[data-palabra]')) {
      const [id, sitio] = [enlace.dataset['palabra'], enlace.closest('li')];
      if (id !== undefined && sitio !== null) this.#enPagina.set(id, { enlace, sitio });
    }
    this.#red = crearRed(
      [...this.#enPagina].map(([id, { enlace }]) => ({
        id,
        nombre: enlace.textContent.trim(),
        vecinos: (enlace.dataset['necesita'] ?? '')
          .split(' ')
          .filter((otra) => otra !== '')
          .map((termino) => ({ termino, vinculo: 'presupone', explicacion: '' })),
      })),
    );
    this.addEventListener('click', this.#alTocar);
    this.#prepararLamina();
  }

  /** La lámina va fuera del texto: si no, cada palabra que se pone en ella haría recomponer el libro entero. */
  #prepararLamina(): void {
    const hoja = this.querySelector<HTMLDialogElement>('[data-lamina]');
    const [corte, capas, aviso, hilos] = ['corte', 'capas', 'aviso-de-red', 'hilos'].map((parte) =>
      hoja?.querySelector(`[data-${parte}]`),
    );
    if (hoja === null || !corte || !capas || !aviso || !hilos) return;
    this.#lamina = { hoja, corte, capas, aviso, hilos };
    this.closest('.hojas')?.append(hoja);
    this.#medidor.observe(corte);
    hoja.addEventListener('click', this.#alTocar);
    hoja.addEventListener('cancel', (suceso) => {
      suceso.preventDefault();
      this.#elegir(null);
    });
    // Chrome la cierra sin preguntar si se insiste con Escape.
    hoja.addEventListener('close', () => {
      if (this.#centro !== null) this.#elegir(null);
    });
    // Mientras está fuera, ni las flechas ni la rueda ni el dedo pasan las hojas de debajo.
    for (const suceso of ['keydown', 'wheel', 'pointerdown'] as const) {
      hoja.addEventListener(
        suceso,
        (uno) => {
          uno.stopPropagation();
        },
        { passive: true },
      );
    }
    for (const suceso of ['pointerover', 'focusin'] as const) {
      hoja.addEventListener(suceso, ({ target }) => {
        this.#senalar(target instanceof Element ? target.closest<HTMLElement>('[data-palabra]') : null);
      });
    }
  }

  readonly #alTocar = (suceso: MouseEvent): void => {
    const { target, ctrlKey, metaKey, shiftKey, altKey } = suceso;
    if (!(target instanceof Element) || ctrlKey || metaKey || shiftKey || altKey) return;
    const id = target.closest<HTMLElement>('[data-palabra]')?.dataset['palabra'];
    // Tocar fuera de la lámina, o su botón, la devuelve al libro.
    const fuera = target === this.#lamina?.hoja && !contiene(target, suceso);
    if (fuera || target.closest('[data-devolver]') !== null) this.#elegir(null);
    // Tocar otra vez la que se está mirando lleva a su página, como cualquier enlace.
    else if (id !== undefined && id !== this.#centro) {
      suceso.preventDefault();
      this.#elegir(id);
    }
  };

  #pedida(almohadilla = location.hash): string | null {
    if (!almohadilla.startsWith(ANCLA)) return null;
    const id = almohadilla.slice(ANCLA.length);
    return this.#enPagina.has(id) ? id : null;
  }

  #sujetarDireccion(): void {
    const suya = `${ANCLA}${this.#centro ?? ''}`;
    if (this.#centro === null || location.hash === suya) return;
    this.#debajo = location.pathname + location.search + location.hash;
    history.replaceState(history.state, '', suya);
  }

  /** Cada palabra es un paso más en el historial, y devolver la lámina los deshace todos. */
  #elegir(id: string | null): void {
    const pasos = this.#centro === null ? 0 : pasosDados(history.state);
    if (id === null && pasos > 0) {
      history.go(-pasos);
      return;
    }
    if (id === null) {
      // Primero se devuelve: mientras hay una elegida, la dirección es la suya.
      this.#mirar(null, true);
      history.replaceState(null, '', this.#debajo);
      return;
    }
    if (this.#centro === null) this.#tocada = id;
    history.pushState({ [PASOS]: pasos + 1 }, '', `${ANCLA}${id}`);
    this.#mirar(id, true);
  }

  #mirar(id: string | null, conMovimiento: boolean): void {
    const lamina = this.#lamina;
    if (id === this.#centro || lamina === null) return;
    const antes = new Map(this.#centro === null ? this.#enPagina : this.#enLamina);
    this.#centro = id;
    const cambiar = (): void => {
      if (id === null) {
        lamina.hoja.close();
        this.#enPagina.get(this.#tocada ?? '')?.enlace.focus({ preventScroll: true });
        return;
      }
      if (!lamina.hoja.open) lamina.hoja.showModal();
      this.#componer(id);
      // Si la lámina se desplaza, se abre por la palabra y no por el aviso.
      this.#enLamina.get(id)?.enlace.focus();
    };
    lamina.hilos.replaceChildren();
    if (!conMovimiento || prefiereMenosMovimiento() || !('startViewTransition' in document)) {
      cambiar();
      this.#tender(false);
      return;
    }
    // Las que se ven antes y después van de un sitio al otro; las demás aparecen o se desvanecen.
    const marcadas = new Set<HTMLElement>();
    const nombrar = (palabras: ReadonlyMap<string, Palabra>): void => {
      for (const sitio of marcadas) sitio.style.removeProperty('view-transition-name');
      this.#red.palabras.forEach((palabra, i) => {
        const sitio = palabras.get(palabra)?.sitio;
        if (sitio === undefined || !seVe(sitio)) return;
        sitio.style.setProperty('view-transition-name', `glo-${i}`);
        marcadas.add(sitio);
      });
    };
    nombrar(antes);
    const viaje = document.startViewTransition(() => {
      cambiar();
      nombrar(id === null ? this.#enPagina : this.#enLamina);
    });
    // Si se toca otra antes de que llegue, este viaje se corta: no es un fallo.
    viaje.ready.catch(() => undefined);
    void viaje.finished.finally(() => {
      for (const sitio of marcadas) sitio.style.removeProperty('view-transition-name');
      if (this.#centro === id) this.#tender(true);
    });
  }

  /** Pone en la lámina todas las que caben, empezando por la vista que más enseña. */
  #componer(id: string): void {
    if (this.#lamina === null) return;
    const { corte, capas, aviso } = this.#lamina;
    this.#medida = medidaDe(corte);
    for (const vista of vistasDe(this.#red, id)) {
      if (aviso.textContent !== vista.aviso) aviso.textContent = vista.aviso;
      capas.replaceChildren(...this.#capasDe(id, vista.palabras));
      for (const apretada of [false, true]) {
        corte.toggleAttribute('data-apretada', apretada);
        if (capas.scrollHeight <= corte.clientHeight + 1) return;
      }
    }
  }

  #capasDe(id: string, palabras: readonly string[]): readonly HTMLElement[] {
    const porAltura = [...Map.groupBy(palabras, this.#red.estrato)].sort(([a], [b]) => a - b);
    const ordenadas = desenredar(
      porAltura.map(([, suyas]) => this.#red.palabras.filter((una) => suyas.includes(una))),
      this.#red.necesita,
    );
    this.#enLamina.clear();
    const capas = porAltura.map(([altura], lugar) => {
      const capa = document.createElement('section');
      capa.className = 'glo-capa';
      capa.style.setProperty('--hondura', String(1 - lugar / Math.max(1, porAltura.length - 1)));
      const rotulo = document.createElement('h2');
      rotulo.textContent = `Estrato ${altura + 1}`;
      const lista = document.createElement('ul');
      for (const una of ordenadas[lugar] ?? []) {
        const sitio = this.#enPagina.get(una)?.sitio.cloneNode(true);
        if (!(sitio instanceof HTMLElement)) continue;
        const enlace = sitio.querySelector('a');
        if (enlace === null) continue;
        enlace.removeAttribute('id');
        sitio.style.removeProperty('view-transition-name');
        if (una === id) {
          enlace.setAttribute('aria-current', 'true');
          sitio.dataset['centro'] = '';
        }
        this.#enLamina.set(una, { sitio, enlace });
        lista.append(sitio);
      }
      capa.append(rotulo, lista);
      return capa;
    });
    return capas.reverse();
  }

  /** La palabra de la lámina que tiene el foco. */
  #enfocada(): string | undefined {
    return [...this.#enLamina].find(([, { enlace }]) => enlace === document.activeElement)?.[0];
  }

  #tender(conMovimiento: boolean): void {
    const papel = this.#lamina?.hilos;
    const centro = this.#centro;
    if (papel === undefined) return;
    papel.replaceChildren();
    if (centro === null) return;
    const origen = papel.getBoundingClientRect();
    const cajas = new Map<string, Caja>();
    for (const [id, { enlace }] of this.#enLamina) {
      for (const nudo of NUDOS) enlace.removeAttribute(nudo);
      const { left, top, width, height } = enlace.getBoundingClientRect();
      cajas.set(id, { x: left - origen.left, y: top - origen.top, ancho: width, alto: height });
    }
    const altura = this.#red.estrato(centro);
    for (const [arriba, hasta] of cajas) {
      for (const abajo of this.#red.necesita(arriba)) {
        const desde = cajas.get(abajo);
        if (desde === undefined) continue;
        // Un nudo donde se ata: el hilo que solo pasa por detrás de una palabra no lo tiene.
        this.#enLamina
          .get(abajo)
          ?.enlace.setAttribute(cuelga(desde, hasta) ? 'data-nudo-abajo' : 'data-nudo-arriba', '');
        this.#enLamina.get(arriba)?.enlace.setAttribute('data-nudo-abajo', '');
        const hilo = document.createElementNS(SVG, 'path');
        const subiendo = this.#red.estrato(abajo) >= altura;
        const lejos = subiendo ? this.#red.estrato(abajo) - altura : altura - this.#red.estrato(arriba);
        hilo.setAttribute('d', trazar(desde, hasta));
        hilo.setAttribute('pathLength', '1');
        hilo.dataset['desde'] = abajo;
        hilo.dataset['hasta'] = arriba;
        const volumen = this.#enLamina.get(abajo)?.sitio.dataset['volumen'];
        if (volumen !== undefined) hilo.dataset['volumen'] = volumen;
        hilo.toggleAttribute('data-directo', abajo === centro || arriba === centro);
        papel.append(hilo);
        // Se tienden desde la palabra elegida, capa a capa: hacia abajo lo que la sostiene, hacia arriba lo demás.
        if (conMovimiento) {
          hilo.animate(
            { strokeDasharray: ['1 1', '1 1'], strokeDashoffset: [subiendo ? 1 : -1, 0] },
            { duration: 420, delay: Math.max(0, lejos) * 160, easing: 'ease-out', fill: 'backwards' },
          );
        }
      }
    }
  }

  /** Al pasar por una palabra se marcan sus hilos. */
  #senalar(enlace: HTMLElement | null): void {
    const id = enlace?.dataset['palabra'];
    for (const hilo of this.#lamina?.hilos.querySelectorAll('path') ?? []) {
      const suyo = id !== undefined && (hilo.dataset['desde'] === id || hilo.dataset['hasta'] === id);
      hilo.toggleAttribute('data-senalado', suyo);
    }
  }
}

/** Cuántas palabras se han mirado desde la página: va en el historial, y así vale aunque se recargue. */
function pasosDados(estado: unknown): number {
  if (typeof estado !== 'object' || estado === null || !(PASOS in estado)) return 0;
  return typeof estado[PASOS] === 'number' ? estado[PASOS] : 0;
}

function seVe(elemento: Element): boolean {
  const { left, right, top, bottom, width } = elemento.getBoundingClientRect();
  return width > 0 && right > 0 && left < innerWidth && bottom > 0 && top < innerHeight;
}

const medidaDe = ({ clientWidth, clientHeight }: Element): string => `${clientWidth} × ${clientHeight}`;

function contiene(elemento: Element, { clientX, clientY }: MouseEvent): boolean {
  const { left, right, top, bottom } = elemento.getBoundingClientRect();
  return clientX >= left && clientX <= right && clientY >= top && clientY <= bottom;
}

if (customElements.get('glo-estratos') === undefined) customElements.define('glo-estratos', Estratos);
