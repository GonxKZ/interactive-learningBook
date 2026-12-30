/**
 * El buscador de preguntas del mapa: un cuadro de texto con una lista debajo, como manda el patrón
 * «combobox» de ARIA. Con las flechas se recorren las preguntas y el mapa enciende las obras de cada una
 * antes de elegirla.
 */
import { buscarPreguntas } from '#aplicacion/biblioteca/mapa/ficha.ts';
import type { CapituloNombrado } from '#aplicacion/biblioteca/mapa/ficha.ts';
import type { Mapa } from '#aplicacion/biblioteca/mapa/mapa.ts';
import type { IdCapitulo } from '#dominio/compartido/identificadores.ts';
import { conMarcado, nodo } from './nodos.ts';

/** La pregunta que el lector tiene señalada en la lista, o `null` si ya no señala ninguna. */
export class PreguntaSenalada extends Event {
  static readonly tipo = 'pregunta-senalada';
  readonly pregunta: IdCapitulo | null;

  constructor(pregunta: IdCapitulo | null) {
    super(PreguntaSenalada.tipo, { bubbles: true });
    this.pregunta = pregunta;
  }
}

/** La que ha elegido. */
export class PreguntaElegida extends Event {
  static readonly tipo = 'pregunta-elegida';
  readonly pregunta: IdCapitulo;

  constructor(pregunta: IdCapitulo) {
    super(PreguntaElegida.tipo, { bubbles: true });
    this.pregunta = pregunta;
  }
}

export class BuscadorDePreguntas extends HTMLElement {
  /** Quien lo usa da los datos cuando hacen falta: al enfocar el cuadro por primera vez. */
  pedirMapa: () => Promise<Mapa | null> = () => Promise.resolve(null);
  #encontradas: readonly CapituloNombrado[] = [];
  #senalada = -1;
  #controlador: AbortController | null = null;

  connectedCallback(): void {
    const entrada = this.#entrada;
    const lista = this.#lista;
    if (entrada === null || lista === null) return;
    this.hidden = false;
    this.#controlador = new AbortController();
    const { signal } = this.#controlador;
    entrada.addEventListener('focus', () => void this.#buscar(), { signal });
    entrada.addEventListener('click', () => void this.#buscar(), { signal });
    entrada.addEventListener('input', () => void this.#buscar(), { signal });
    entrada.addEventListener('keydown', this.#alTeclear, { signal });
    this.addEventListener('focusout', () => this.#cerrar(), { signal });
    // Al pulsar en la lista, el cuadro no pierde el foco: la lista se cerraría antes del clic.
    lista.addEventListener('mousedown', (evento) => evento.preventDefault(), { signal });
    lista.addEventListener('pointermove', (evento) => this.#senalar(this.#lugarDe(evento.target)), {
      signal,
    });
    lista.addEventListener('pointerleave', () => this.#senalar(-1), { signal });
    lista.addEventListener('click', (evento) => this.#elegir(this.#lugarDe(evento.target)), { signal });
  }

  disconnectedCallback(): void {
    this.#controlador?.abort();
  }

  get #entrada(): HTMLInputElement | null {
    return this.querySelector('input');
  }

  get #lista(): HTMLUListElement | null {
    return this.querySelector('ul');
  }

  #lugarDe(objetivo: EventTarget | null): number {
    const opcion = objetivo instanceof Element ? objetivo.closest<HTMLElement>('[role="option"]') : null;
    return opcion === null ? -1 : Number(opcion.dataset['lugar']);
  }

  async #buscar(): Promise<void> {
    const entrada = this.#entrada;
    const lista = this.#lista;
    const mapa = await this.pedirMapa();
    if (entrada === null || lista === null || document.activeElement !== entrada) return;
    this.#encontradas = mapa === null ? [] : buscarPreguntas(mapa, entrada.value);
    this.#senalada = -1;
    entrada.removeAttribute('aria-activedescendant');
    const opciones = this.#encontradas.map(({ numero, pregunta }, lugar) => {
      const opcion = nodo(
        'li',
        'preguntas__opcion',
        nodo('span', 'preguntas__numero', numero),
        nodo('span', 'preguntas__texto', ...conMarcado(pregunta)),
      );
      opcion.id = `pregunta-${String(lugar)}`;
      opcion.role = 'option';
      opcion.ariaSelected = 'false';
      opcion.dataset['lugar'] = String(lugar);
      return opcion;
    });
    const vacio = nodo(
      'li',
      'preguntas__vacio',
      mapa === null ? 'No se han podido cargar las preguntas.' : 'Ninguna pregunta lleva esas palabras.',
    );
    vacio.role = 'option';
    vacio.ariaDisabled = 'true';
    lista.replaceChildren(...(opciones.length === 0 ? [vacio] : opciones));
    lista.scrollTop = 0;
    lista.hidden = false;
    entrada.ariaExpanded = 'true';
  }

  #cerrar(): void {
    const lista = this.#lista;
    const entrada = this.#entrada;
    if (lista === null || entrada === null || lista.hidden) return;
    lista.hidden = true;
    entrada.ariaExpanded = 'false';
    this.#senalar(-1);
  }

  #senalar(lugar: number): void {
    if (lugar === this.#senalada) return;
    const opciones = this.#lista?.children;
    opciones?.item(this.#senalada)?.setAttribute('aria-selected', 'false');
    this.#senalada = lugar;
    const opcion = lugar === -1 ? null : opciones?.item(lugar);
    opcion?.setAttribute('aria-selected', 'true');
    if (opcion === null || opcion === undefined) this.#entrada?.removeAttribute('aria-activedescendant');
    else this.#entrada?.setAttribute('aria-activedescendant', opcion.id);
    this.dispatchEvent(new PreguntaSenalada(this.#encontradas[lugar]?.id ?? null));
  }

  #elegir(lugar: number): void {
    const elegida = this.#encontradas[lugar];
    const entrada = this.#entrada;
    if (elegida === undefined || entrada === null) return;
    this.#cerrar();
    entrada.value = '';
    this.dispatchEvent(new PreguntaElegida(elegida.id));
  }

  readonly #alTeclear = (evento: KeyboardEvent): void => {
    const abierta = this.#lista?.hidden === false;
    const cuantas = this.#encontradas.length;
    if (evento.key === 'ArrowDown' || evento.key === 'ArrowUp') {
      evento.preventDefault();
      if (!abierta) {
        void this.#buscar();
        return;
      }
      if (cuantas === 0) return;
      const paso = evento.key === 'ArrowDown' ? 1 : -1;
      const desde = this.#senalada === -1 && paso === -1 ? cuantas : this.#senalada;
      this.#senalar((desde + paso + cuantas) % cuantas);
      this.#lista.children.item(this.#senalada)?.scrollIntoView({ block: 'nearest' });
    } else if (evento.key === 'Enter' && abierta) {
      evento.preventDefault();
      // Con una sola pregunta en la lista no hace falta señalarla.
      this.#elegir(cuantas === 1 ? 0 : this.#senalada);
    } else if (evento.key === 'Escape' && abierta) {
      evento.preventDefault();
      this.#cerrar();
    }
  };
}

customElements.define('buscador-de-preguntas', BuscadorDePreguntas);
