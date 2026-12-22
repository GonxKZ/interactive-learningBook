/**
 * `<Secuencia>` en marcha. Se toca una flecha, una barra, una espera o un nombre y al pie se lee por qué. Con las
 * flechas del teclado se anda por ella, hacia delante y hacia atrás, y lo que aún no ha pasado se queda a lápiz.
 */
class Secuencia extends HTMLElement {
  /** Los textos de los pasos, por orden. Son una sola parada del tabulador. */
  #textos: readonly HTMLButtonElement[] = [];
  #actual = 0;
  #recorriendo = false;

  connectedCallback(): void {
    const figura = this.querySelector('.sec');
    if (figura === null || this.#textos.length > 0) return;
    this.#textos = [...this.querySelectorAll<HTMLButtonElement>('button[data-paso]')];
    figura.classList.add('sec-viva');
    for (const boton of this.querySelectorAll('button')) boton.disabled = false;
    this.addEventListener('click', this.#tocar);
    this.addEventListener('keydown', this.#teclear);
    this.addEventListener('focusin', ({ target }) => {
      const paso = this.#pasoEn(target);
      if (paso !== null) this.#ir(paso, this.#recorriendo);
    });
    this.addEventListener('pointerover', ({ target, pointerType }) => {
      if (pointerType === 'mouse') this.#ensenar(this.#pasoEn(target) ?? this.#actual, this.#quienEn(target));
    });
    this.addEventListener('pointerleave', () => this.#ensenar(this.#actual));
    this.#ir(0, false);
  }

  #pasoEn(objetivo: EventTarget | null): number | null {
    const id =
      objetivo instanceof Element ? objetivo.closest<HTMLElement>('[data-paso]')?.dataset['paso'] : undefined;
    const lugar = this.#textos.findIndex((texto) => texto.dataset['paso'] === id);
    return lugar === -1 ? null : lugar;
  }

  #quienEn(objetivo: EventTarget | null): string | null {
    return objetivo instanceof Element
      ? (objetivo.closest<HTMLElement>('[data-quien]')?.dataset['quien'] ?? null)
      : null;
  }

  readonly #tocar = ({ target }: Event): void => {
    const paso = this.#pasoEn(target);
    const quien = this.#quienEn(target);
    if (paso !== null) {
      this.#ir(paso, true);
      // Quien toca la espera donde sigue, en la página de después, no quiere volver a la de antes.
      const texto = this.#textos[paso];
      const suTramo = target instanceof Element ? target.closest('.sec-tramo') : null;
      if (suTramo?.contains(texto ?? null) === true) texto?.focus({ preventScroll: true });
    } else if (quien !== null) this.#ensenar(this.#actual, quien);
  };

  readonly #teclear = (evento: KeyboardEvent): void => {
    if (this.#pasoEn(evento.target) === null || evento.altKey || evento.ctrlKey || evento.metaKey) return;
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
    if (destino < 0 || destino > ultimo) return;
    this.#recorriendo = true;
    this.#textos[destino]?.focus();
  };

  /** Se queda en un paso. Recorriendo la secuencia, lo de después pasa a lápiz y la flecha se dibuja al llegar. */
  #ir(paso: number, recorriendo: boolean): void {
    const cambia = paso !== this.#actual || recorriendo !== this.#recorriendo;
    this.#actual = paso;
    this.#recorriendo = recorriendo;
    this.#textos.forEach((texto, lugar) => {
      texto.tabIndex = lugar === paso ? 0 : -1;
    });
    const id = this.#textos[paso]?.dataset['paso'];
    for (const pieza of this.querySelectorAll<HTMLElement | SVGElement>('[data-paso]')) {
      const suyo = this.#pasoEn(pieza) ?? 0;
      pieza.toggleAttribute('data-futuro', recorriendo && suyo > paso);
      if (!pieza.matches('.sec-flecha')) continue;
      pieza.classList.toggle('sec-anda', recorriendo && cambia && pieza.dataset['paso'] === id);
    }
    this.#ensenar(paso);
  }

  /** Enciende un paso o un participante y escribe al pie lo que hay que saber de él. */
  #ensenar(paso: number, quien: string | null = null): void {
    const id = quien === null ? this.#textos[paso]?.dataset['paso'] : undefined;
    for (const pieza of this.querySelectorAll<HTMLElement | SVGElement>('[data-paso], [data-quien]')) {
      const { paso: suyo, quien: suya } = pieza.dataset;
      pieza.toggleAttribute('data-luz', quien === null ? suyo === id : suya === quien);
    }
    for (const tramo of this.querySelectorAll('.sec-tramo')) {
      const explicaciones = [...tramo.querySelectorAll<HTMLElement>('.sec-pie > p')];
      const empiezan = explicaciones.filter((una) => una.matches('[data-de]:not(.sec-ya-dicho)'));
      const primero = this.#textos.findIndex((texto) => texto.dataset['paso'] === empiezan[0]?.dataset['de']);
      // Donde el paso no se ve, lo más cercano: el principio en los tramos que siguen y el final en los de antes.
      const cercana = paso < primero ? empiezan.at(0) : empiezan.at(-1);
      const visto =
        quien === null
          ? (explicaciones.find(({ dataset }) => dataset['de'] === id) ?? cercana)
          : explicaciones.find(({ dataset }) => dataset['del'] === quien);
      for (const una of explicaciones) una.toggleAttribute('data-visto', una === visto);
    }
  }
}

if (customElements.get('ed-secuencia') === undefined) customElements.define('ed-secuencia', Secuencia);
