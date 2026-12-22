/**
 * El arranque de `<Bytes>`. Deja la tira lista para tocarla y trae lo demás, que hace cuentas con todas las
 * cifras y pesa, la primera vez que alguien se acerca con el ratón, el dedo o el teclado. Quien solo lee la
 * página no lo descarga.
 */
class Bytes extends HTMLElement {
  #pedido = false;
  #listo = false;
  /** Lo que se ha pulsado mientras llegaba el módulo. */
  #pulsado: HTMLElement | null = null;

  connectedCallback(): void {
    if (this.#pedido || this.#listo) return;
    this.#activar(true);
    this.addEventListener('pointerover', this.#traer);
    this.addEventListener('focusin', this.#traer);
    this.addEventListener('click', this.#apuntar);
  }

  #activar(activos: boolean): void {
    for (const control of this.querySelectorAll<HTMLButtonElement | HTMLInputElement>('button, input'))
      control.disabled = !activos;
  }

  readonly #apuntar = (evento: Event): void => {
    if (this.#listo || !(evento.target instanceof Element)) return;
    this.#pulsado = evento.target.closest('button');
    this.#traer();
  };

  readonly #traer = (): void => {
    if (this.#pedido) return;
    this.#pedido = true;
    void import('../bytes/montar.ts').then(
      ({ montar }) => {
        this.#soltar();
        const figura = this.querySelector<HTMLElement>('.by');
        if (figura !== null) montar(figura);
        this.#listo = true;
        this.#pulsado?.click();
      },
      () => {
        // Sin conexión no hay nada que enseñar al tocar: la tira se queda como la página impresa.
        this.#soltar();
        this.#activar(false);
      },
    );
  };

  #soltar(): void {
    this.removeEventListener('pointerover', this.#traer);
    this.removeEventListener('focusin', this.#traer);
    this.removeEventListener('click', this.#apuntar);
  }
}

if (customElements.get('ed-bytes') === undefined) customElements.define('ed-bytes', Bytes);
