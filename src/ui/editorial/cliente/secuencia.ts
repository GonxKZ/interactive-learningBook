/**
 * `<Secuencia>` en marcha. Se toca una flecha, una barra, una espera o un nombre y al pie se lee por qué. Con las
 * flechas del teclado se anda por ella, hacia delante y hacia atrás, y lo que aún no ha pasado se queda a lápiz.
 */
import { lejosDeLaCaja, lejosDelSegmento } from '../secuencia/cercania.ts';

/** Un trazo se ve más ancho que la línea por la que va. */
const MEDIO_TRAZO = 3;

/** Lo que se ha tocado: un paso, un participante o nada de nada. */
interface Tocado {
  readonly paso: number | null;
  readonly quien: string | null;
}

function lejos(pieza: Element, x: number, y: number): number {
  const flecha = pieza.closest('.sec-caja');
  if (flecha === null) return lejosDeLaCaja({ x, y }, pieza.getBoundingClientRect());
  const { left, right, top, bottom } = flecha.getBoundingClientRect();
  const alReves = pieza.getAttribute('x1') === '100%';
  const llana = pieza.getAttribute('y2') === '0%';
  const desde = { x: alReves ? right : left, y: top };
  const hasta = { x: alReves ? left : right, y: llana ? top : bottom };
  return Math.max(0, lejosDelSegmento({ x, y }, desde, hasta) - MEDIO_TRAZO);
}

/** Un tramo del dibujo con su explicación, que puede estar debajo o, si no cabe, ser una nota encima. */
interface Tramo {
  readonly entero: HTMLElement;
  readonly plano: HTMLElement;
  readonly pie: HTMLElement;
}

/** Si la explicación cae en otra página que su dibujo, o alguno de los dos se parte. */
function noCabe({ plano, pie }: Tramo): boolean {
  const [dibujo, partido] = plano.getClientRects();
  const [explicacion, partida] = pie.getClientRects();
  if (dibujo === undefined || explicacion === undefined) return false;
  return partido !== undefined || partida !== undefined || Math.abs(explicacion.left - dibujo.left) > 1;
}

class Secuencia extends HTMLElement {
  /** Los textos de los pasos, por orden. Son una sola parada del tabulador. */
  #textos: readonly HTMLButtonElement[] = [];
  #bandas: readonly HTMLElement[] = [];
  #tramos: readonly Tramo[] = [];
  #actual = 0;
  #recorriendo = false;
  #medida = 0;
  #oyentes: AbortController | null = null;
  readonly #tamano = new ResizeObserver(() => {
    this.#pedirMedida();
  });

  connectedCallback(): void {
    const figura = this.querySelector('.sec');
    if (figura === null) return;
    if (this.#textos.length === 0) this.#preparar(figura);
    this.#oyentes = new AbortController();
    const { signal } = this.#oyentes;
    addEventListener('resize', this.#pedirMedida, { signal });
    addEventListener('beforeprint', this.#recoger, { signal });
    // La página en la que cae cada cosa depende también de lo que haya antes.
    document.addEventListener('libro:pagina-quieta', this.#repasar, { signal, capture: true });
    this.#tamano.observe(this);
  }

  disconnectedCallback(): void {
    this.#oyentes?.abort();
    this.#tamano.disconnect();
    cancelAnimationFrame(this.#medida);
  }

  #preparar(figura: Element): void {
    this.#textos = [...this.querySelectorAll<HTMLButtonElement>('button[data-paso]')];
    this.#bandas = [...this.querySelectorAll<HTMLElement>('.sec-banda')];
    this.#tramos = [...this.querySelectorAll<HTMLElement>('.sec-tramo')].flatMap((entero) => {
      const plano = entero.querySelector<HTMLElement>('.sec-plano');
      const pie = entero.querySelector<HTMLElement>('.sec-pie');
      return plano === null || pie === null ? [] : [{ entero, plano, pie }];
    });
    figura.classList.add('sec-viva');
    for (const boton of this.querySelectorAll('button')) boton.disabled = false;
    this.addEventListener('click', this.#tocar);
    this.addEventListener('keydown', this.#teclear);
    this.addEventListener('focusin', ({ target }) => {
      const paso = this.#pasoDe(target);
      if (paso === null) return;
      this.#ir(paso, this.#recorriendo);
      this.#anotar(this.#textos[paso]);
    });
    this.addEventListener('focusout', ({ relatedTarget }) => {
      if (!(relatedTarget instanceof Node && this.contains(relatedTarget))) this.#recoger();
    });
    this.addEventListener('pointermove', (evento) => {
      // Con la nota abierta, lo que dice es lo que se ha tocado.
      if (evento.pointerType !== 'mouse' || this.#nota() !== null) return;
      const { paso, quien } = this.#tocadoEn(evento);
      this.#ensenar(paso ?? this.#actual, quien);
    });
    this.addEventListener('pointerleave', () => {
      if (this.#nota() === null) this.#ensenar(this.#actual);
    });
    this.#ir(0, false);
  }

  /* — Qué se ha tocado ———————————————————————————————————————————————————————— */

  #lugarDe(id: string | undefined): number | null {
    const lugar = this.#textos.findIndex((texto) => texto.dataset['paso'] === id);
    return lugar === -1 ? null : lugar;
  }

  #pasoDe(objetivo: EventTarget | null): number | null {
    return objetivo instanceof Element
      ? this.#lugarDe(objetivo.closest<HTMLElement>('[data-paso]')?.dataset['paso'])
      : null;
  }

  /** En el dibujo, lo más cercano al dedo: donde se juntan dos flechas, sus zonas se pisan. */
  #tocadoEn({ target, clientX, clientY }: MouseEvent): Tocado {
    if (!(target instanceof Element)) return { paso: null, quien: null };
    const quien = target.closest<HTMLElement>('[data-quien]')?.dataset['quien'] ?? null;
    if (quien !== null || target.closest('.sec-trazos') === null)
      return { paso: this.#pasoDe(target), quien };
    const cercanas = document
      .elementsFromPoint(clientX, clientY)
      .filter((una) => this.contains(una) && una.matches('.sec-agarre, .sec-hace, .sec-espera'))
      .map((una) => ({ una, cuanto: lejos(una, clientX, clientY) }))
      .sort((una, otra) => una.cuanto - otra.cuanto);
    return { paso: this.#pasoDe(cercanas[0]?.una ?? target), quien };
  }

  readonly #tocar = (evento: MouseEvent): void => {
    const { target } = evento;
    if (!(target instanceof Element)) return;
    const va = this.#lugarDe(target.closest<HTMLElement>('[data-va]')?.dataset['va']);
    if (va !== null) {
      this.#llevar(va);
      return;
    }
    const { paso, quien } = this.#tocadoEn(evento);
    const banda = target.closest('.sec-banda');
    if (paso !== null) {
      this.#ir(paso, true);
      // Quien toca la espera donde sigue, en la página de después, no quiere volver a la de antes.
      const texto = this.#textos[paso];
      const suTramo = target.closest('.sec-tramo');
      if (suTramo?.contains(texto ?? null) === true) texto?.focus({ preventScroll: true });
      this.#anotar(target.closest('.sec-texto') ?? banda ?? texto);
    } else if (quien !== null) {
      this.#ensenar(this.#actual, quien);
      this.#anotar(target.closest('.sec-plano')?.querySelector('.sec-banda'));
    } else if (target.closest('.sec-pie') === null) this.#recoger();
  };

  readonly #teclear = (evento: KeyboardEvent): void => {
    if (evento.altKey || evento.ctrlKey || evento.metaKey) return;
    if (evento.key === 'Escape' && this.#nota() !== null) {
      evento.stopPropagation();
      this.#recoger();
      return;
    }
    if (this.#pasoDe(evento.target) === null) return;
    const ultimo = this.#textos.length - 1;
    const destinos: Readonly<Record<string, number>> = {
      ArrowDown: this.#actual + 1,
      ArrowRight: this.#actual + 1,
      ArrowUp: this.#actual - 1,
      ArrowLeft: this.#actual - 1,
      Home: 0,
      End: ultimo,
    };
    const destino = destinos[evento.key];
    if (destino === undefined) return;
    evento.preventDefault();
    if (destino >= 0 && destino <= ultimo) this.#llevar(destino);
  };

  /** Va a un paso, aunque esté en otra página. */
  #llevar(paso: number): void {
    this.#recorriendo = true;
    this.#textos[paso]?.focus();
  }

  /* — Lo que se ve ———————————————————————————————————————————————————————————— */

  /** Se queda en un paso. Recorriendo la secuencia, lo de después pasa a lápiz y la flecha se dibuja al llegar. */
  #ir(paso: number, recorriendo: boolean): void {
    const cambia = paso !== this.#actual || recorriendo !== this.#recorriendo;
    this.#actual = paso;
    this.#recorriendo = recorriendo;
    this.#textos.forEach((texto, lugar) => {
      texto.tabIndex = lugar === paso ? 0 : -1;
    });
    const texto = this.#textos[paso];
    const bandaDe = (pieza: Element): number => this.#bandas.findIndex((banda) => banda.contains(pieza));
    const ahora = texto === undefined ? 0 : bandaDe(texto);
    const acabada = paso === this.#textos.length - 1;
    for (const pieza of this.querySelectorAll<HTMLElement | SVGElement>('[data-paso]')) {
      // De lo que ya ha empezado, lo que cae más abajo tampoco ha pasado todavía.
      const falta = (this.#pasoDe(pieza) ?? 0) > paso || bandaDe(pieza) > ahora;
      pieza.toggleAttribute('data-futuro', recorriendo && !acabada && falta);
      if (!pieza.matches('.sec-flecha')) continue;
      const suya = pieza.dataset['paso'] === texto?.dataset['paso'];
      pieza.classList.toggle('sec-anda', recorriendo && cambia && suya);
    }
    this.#ensenar(paso);
  }

  /** Enciende un paso o un participante y escribe al pie lo que hay que saber de él. */
  #ensenar(paso: number, quien: string | null = null): void {
    const id = quien === null ? this.#textos[paso]?.dataset['paso'] : undefined;
    const cerca = new Set<string | undefined>();
    for (const { pie } of this.#tramos) {
      const explicaciones = [...pie.querySelectorAll<HTMLElement>(':scope > p')];
      const empiezan = explicaciones.filter((una) => una.matches('[data-de]:not(.sec-ya-dicho)'));
      const primero = this.#lugarDe(empiezan[0]?.dataset['de']) ?? 0;
      // Donde el paso no se ve, lo más cercano: el principio en los tramos que siguen y el final en los de antes.
      const cercana = paso < primero ? empiezan.at(0) : empiezan.at(-1);
      const suya = explicaciones.find(({ dataset }) =>
        quien === null ? dataset['de'] === id : dataset['del'] === quien,
      );
      const visto = suya ?? (quien === null ? cercana : undefined);
      for (const una of explicaciones) una.toggleAttribute('data-visto', una === visto);
      if (quien !== null) continue;
      for (const { dataset } of suya?.querySelectorAll<HTMLElement>('[data-va]') ?? [])
        cerca.add(dataset['va']);
    }
    for (const pieza of this.querySelectorAll<HTMLElement | SVGElement>('[data-paso], [data-quien]')) {
      const { paso: suyo, quien: suya } = pieza.dataset;
      pieza.toggleAttribute('data-luz', quien === null ? suyo !== undefined && suyo === id : suya === quien);
      pieza.toggleAttribute('data-cerca', suyo !== undefined && cerca.has(suyo));
    }
  }

  /* — La nota, cuando la explicación no cabe debajo —————————————————————————————— */

  #nota(): Tramo | null {
    return this.#tramos.find(({ entero, pie }) => pie.parentElement !== entero) ?? null;
  }

  /** Pone la explicación junto a lo que se ha tocado, por donde haya más sitio en su página. */
  #anotar(donde: Element | null | undefined): void {
    this.#recoger();
    const tramo = this.#tramos.find(({ entero }) => entero.contains(donde ?? null));
    if (donde === null || donde === undefined || tramo?.entero.matches('.sec-con-nota') !== true) return;
    const banda = donde.closest('.sec-banda');
    if (banda === null) return;
    const { left, top, bottom } = banda.getBoundingClientRect();
    const hoja =
      [...tramo.plano.getClientRects()].find((parte) => parte.left <= left + 1 && left < parte.right) ??
      tramo.plano.getBoundingClientRect();
    const [encima, debajo] = [top - hoja.top, hoja.bottom - bottom];
    tramo.pie.toggleAttribute('data-arriba', encima > debajo);
    tramo.pie.style.setProperty('--libre', `${Math.round(Math.max(encima, debajo))}px`);
    banda.append(tramo.pie);
  }

  readonly #recoger = (): void => {
    for (const { entero, pie } of this.#tramos) if (pie.parentElement !== entero) entero.append(pie);
  };

  /** Al pasar la hoja se mira si algo se ha corrido. Volver a componer cuesta, y solo se hace si hace falta. */
  readonly #repasar = (): void => {
    const debajo = this.#tramos.filter(({ entero }) => !entero.matches('.sec-con-nota'));
    if (debajo.some(noCabe)) this.#pedirMedida();
  };

  readonly #pedirMedida = (): void => {
    cancelAnimationFrame(this.#medida);
    this.#medida = requestAnimationFrame(this.#medir);
  };

  /** Decide, tramo a tramo, si la explicación va debajo o en una nota. Lo que decide uno mueve a los que siguen. */
  readonly #medir = (): void => {
    const abierta = this.#nota() !== null;
    this.#recoger();
    for (const { entero } of this.#tramos) entero.classList.remove('sec-con-nota');
    for (const tramo of this.#tramos) tramo.entero.classList.toggle('sec-con-nota', noCabe(tramo));
    if (abierta) this.#anotar(this.#textos[this.#actual]);
  };
}

if (customElements.get('ed-secuencia') === undefined) customElements.define('ed-secuencia', Secuencia);
