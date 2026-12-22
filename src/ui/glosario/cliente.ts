/**
 * El corte del vocabulario, en marcha. Al tocar una palabra se retiran las que no tienen que ver con ella y
 * las demás se juntan en sus capas, recortadas en papel y unidas por hilos. La palabra elegida va en la
 * dirección de la página, así que se puede enlazar y se vuelve con «atrás».
 */
import { crearRed } from '#dominio/ontologia/red.ts';
import type { Red } from '#dominio/ontologia/red.ts';
import { prefiereMenosMovimiento } from '#ui/movimiento/movil.ts';
import { desenredar, trazar } from './hilos.ts';
import type { Caja } from './hilos.ts';

interface Palabra {
  readonly id: string;
  readonly sitio: HTMLElement;
  readonly enlace: HTMLAnchorElement;
  readonly lista: HTMLElement;
}
type Papel = 'centro' | 'debajo' | 'encima';

const SVG = 'http://www.w3.org/2000/svg';
const ANCLA = '#palabra-';
/** Con más, encima se dejan solo las que la piden directamente. */
const CABEN_ENCIMA = 40;

const palabrasDe = (cuantas: number): string => (cuantas === 1 ? '1 palabra' : `${cuantas} palabras`);

class Estratos extends HTMLElement {
  #red: Red = crearRed([]);
  readonly #palabras = new Map<string, Palabra>();
  #papeles = new Map<string, Papel>();
  #centro: string | null = null;
  /** La última que se miró: ahí vuelve el foco al salir de ella. */
  #ultima: string | null = null;
  readonly #medidor = new ResizeObserver(() => {
    this.#tender(false);
  });
  readonly #alVolver = (): void => {
    this.#mirar(this.#pedida(), true);
  };

  connectedCallback(): void {
    if (this.#palabras.size === 0) this.#preparar();
    addEventListener('popstate', this.#alVolver);
    const corte = this.querySelector('[data-corte]');
    if (corte !== null) this.#medidor.observe(corte);
    this.#mirar(this.#pedida(), false);
  }

  disconnectedCallback(): void {
    removeEventListener('popstate', this.#alVolver);
    this.#medidor.disconnect();
  }

  #preparar(): void {
    for (const enlace of this.querySelectorAll<HTMLAnchorElement>('[data-palabra]')) {
      const [id, sitio, lista] = [enlace.dataset['palabra'], enlace.closest('li'), enlace.closest('ul')];
      if (id !== undefined && sitio !== null && lista !== null) {
        this.#palabras.set(id, { id, enlace, sitio, lista });
      }
    }
    this.#red = crearRed(
      [...this.#palabras.values()].map(({ id, enlace }) => ({
        id,
        nombre: enlace.textContent.trim(),
        vecinos: (enlace.dataset['necesita'] ?? '')
          .split(' ')
          .filter((otra) => otra !== '')
          .map((termino) => ({ termino, vinculo: 'presupone', explicacion: '' })),
      })),
    );
    this.addEventListener('click', (suceso) => {
      const { target, ctrlKey, metaKey, shiftKey, altKey } = suceso;
      if (!(target instanceof Element) || ctrlKey || metaKey || shiftKey || altKey) return;
      const id = target.closest<HTMLElement>('[data-palabra]')?.dataset['palabra'];
      if (target.closest('[data-todas]') !== null) this.#elegir(null);
      // Tocar otra vez la que se está mirando lleva a su página, como cualquier enlace.
      else if (id !== undefined && id !== this.#centro) {
        suceso.preventDefault();
        this.#elegir(id);
      }
    });
    this.addEventListener('keydown', ({ key }) => {
      if (key === 'Escape' && this.#centro !== null) this.#elegir(null);
    });
    for (const suceso of ['pointerover', 'focusin'] as const) {
      this.addEventListener(suceso, ({ target }) => {
        this.#senalar(target instanceof Element ? target.closest('[data-palabra]') : null);
      });
    }
  }

  #pedida(): string | null {
    const id = decodeURIComponent(location.hash).slice(ANCLA.length);
    return location.hash.startsWith(ANCLA) && this.#palabras.has(id) ? id : null;
  }

  #elegir(id: string | null): void {
    history.pushState(null, '', id === null ? location.pathname + location.search : `${ANCLA}${id}`);
    this.#mirar(id, true);
  }

  /** Las que se quedan al mirar una, con lo que son para ella. */
  #alrededor(id: string): ReadonlyMap<string, Papel> {
    const encima = this.#red.despues(id);
    const caben = new Set(encima.length > CABEN_ENCIMA ? this.#red.necesitan(id) : encima);
    const debajo = this.#red.antes(id);
    for (const otra of debajo) caben.delete(otra);
    return new Map<string, Papel>([
      ...debajo.map((otra) => [otra, 'debajo'] as const),
      ...[...caben].map((otra) => [otra, 'encima'] as const),
      [id, 'centro'],
    ]);
  }

  #mirar(id: string | null, conMovimiento: boolean): void {
    if (id === this.#centro) return;
    const antes = this.#papeles;
    const despues = id === null ? new Map<string, Papel>() : new Map(this.#alrededor(id));
    const cambiar = (): void => {
      this.#colocar(id, despues);
      this.#contar(id);
    };
    this.#centro = id;
    this.#ultima = id ?? this.#ultima;
    this.#papeles = despues;
    this.querySelector('[data-hilos]')?.replaceChildren();
    if (!conMovimiento || prefiereMenosMovimiento() || !('startViewTransition' in document)) {
      cambiar();
      this.#tender(false);
      return;
    }
    // Las que siguen a la vista van de su sitio de antes al nuevo; el resto se desvanece.
    const viajan = [...new Set([...antes.keys(), ...despues.keys()])].flatMap((una) => {
      const palabra = this.#palabras.get(una);
      return palabra === undefined ? [] : [palabra.sitio];
    });
    viajan.forEach((sitio, i) => {
      sitio.style.setProperty('view-transition-name', `glo-${i}`);
    });
    const viaje = document.startViewTransition(cambiar);
    void viaje.finished.finally(() => {
      if (this.#papeles !== despues) return;
      for (const sitio of viajan) sitio.style.removeProperty('view-transition-name');
      this.#tender(true);
    });
  }

  #colocar(id: string | null, papeles: ReadonlyMap<string, Papel>): void {
    // Cambiar una palabra de sitio le quita el foco: se le devuelve al acabar.
    const foco = this.contains(document.activeElement) ? this.#ultima : null;
    this.toggleAttribute('data-mirando', id !== null);
    // Vuelven a su orden de siempre y, si se mira una, las suyas pasan delante en el orden que menos enreda.
    for (const palabra of this.#red.palabras) {
      const { sitio, lista } = this.#palabras.get(palabra) ?? {};
      if (sitio === undefined || lista === undefined) continue;
      lista.append(sitio);
      const papel = papeles.get(palabra);
      if (papel === undefined) delete sitio.dataset['papel'];
      else sitio.dataset['papel'] = papel;
    }
    const capas = [...Map.groupBy(papeles.keys(), this.#red.estrato)].sort(([a], [b]) => a - b);
    const ordenadas = desenredar(
      capas.map(([, palabras]) => this.#red.palabras.filter((una) => palabras.includes(una))),
      this.#red.necesita,
    );
    for (const una of ordenadas.flat()) {
      const { sitio, lista } = this.#palabras.get(una) ?? {};
      if (sitio !== undefined) lista?.append(sitio);
    }
    for (const estrato of this.querySelectorAll<HTMLElement>('[data-estrato]')) {
      estrato.hidden = id !== null && estrato.querySelector('[data-papel]') === null;
    }
    for (const { id: otra, enlace } of this.#palabras.values()) {
      if (otra === id) enlace.setAttribute('aria-current', 'true');
      else enlace.removeAttribute('aria-current');
    }
    if (foco !== null) this.#palabras.get(foco)?.enlace.focus({ preventScroll: true });
    if (id !== null) this.#palabras.get(id)?.sitio.scrollIntoView({ block: 'nearest' });
  }

  #contar(id: string | null): void {
    const aviso = this.querySelector('[data-aviso-de-red]');
    const vuelta = this.querySelector<HTMLElement>('[data-vuelta]');
    if (vuelta !== null) vuelta.hidden = id === null;
    if (aviso === null) return;
    if (id === null) {
      aviso.textContent = '';
      return;
    }
    const [debajo, encima] = [this.#red.antes(id).length, this.#red.despues(id).length];
    const directas = this.#red.necesitan(id).length;
    const sostenida =
      debajo === 0 ? 'se entiende sola' : `descansa sobre ${palabrasDe(debajo)}: léelas de abajo arriba`;
    const sostiene =
      encima === 0
        ? 'Ninguna otra la pide todavía.'
        : encima > CABEN_ENCIMA
          ? `Sin ella no se entenderían ${palabrasDe(encima)}. Aquí están las ${directas} que la piden directamente.`
          : `Sin ella no se ${encima === 1 ? 'entendería' : 'entenderían'} ${palabrasDe(encima)}.`;
    aviso.textContent = `«${this.#red.nombre(id)}» ${sostenida}. ${sostiene} Tócala otra vez para leer su ficha.`;
  }

  #tender(conMovimiento: boolean): void {
    const papel = this.querySelector('[data-hilos]');
    const centro = this.#centro;
    if (papel === null) return;
    papel.replaceChildren();
    if (centro === null) return;
    const origen = papel.getBoundingClientRect();
    const cajas = new Map<string, Caja>();
    for (const id of this.#papeles.keys()) {
      const caja = this.#palabras.get(id)?.enlace.getBoundingClientRect();
      if (caja === undefined) continue;
      const { left, top, width, height } = caja;
      cajas.set(id, { x: left - origen.left, y: top - origen.top, ancho: width, alto: height });
    }
    const altura = this.#red.estrato(centro);
    for (const [arriba, hasta] of cajas) {
      for (const abajo of this.#red.necesita(arriba)) {
        const desde = cajas.get(abajo);
        if (desde === undefined) continue;
        const hilo = document.createElementNS(SVG, 'path');
        const subiendo = this.#red.estrato(abajo) >= altura;
        const lejos = subiendo ? this.#red.estrato(abajo) - altura : altura - this.#red.estrato(arriba);
        hilo.setAttribute('d', trazar(desde, hasta));
        hilo.setAttribute('pathLength', '1');
        hilo.dataset['desde'] = abajo;
        hilo.dataset['hasta'] = arriba;
        const volumen = this.#palabras.get(abajo)?.sitio.dataset['volumen'];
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
  #senalar(enlace: Element | null): void {
    const id = enlace instanceof HTMLElement ? enlace.dataset['palabra'] : undefined;
    for (const hilo of this.querySelectorAll<SVGPathElement>('[data-hilos] path')) {
      const suyo = id !== undefined && (hilo.dataset['desde'] === id || hilo.dataset['hasta'] === id);
      hilo.toggleAttribute('data-senalado', suyo);
    }
  }
}

if (customElements.get('glo-estratos') === undefined) customElements.define('glo-estratos', Estratos);
