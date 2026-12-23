/**
 * El arranque de `<Bytes>`. Deja la tira lista para tocarla y trae lo demás, que hace cuentas con todas las
 * cifras y pesa, la primera vez que alguien se acerca con el ratón, el dedo o el teclado. Quien solo lee la
 * página no lo descarga.
 */
const DEDO = ['pointerdown', 'pointerup', 'pointercancel'] as const;

class Bytes extends HTMLElement {
  #pedido = false;
  #listo = false;
  /** Lo que se ha pulsado mientras llegaba el módulo. */
  #pulsado: HTMLElement | null = null;
  /** Donde se ha posado el dedo mientras llegaba el módulo, si no se ha levantado. */
  #posado: Element | null = null;

  connectedCallback(): void {
    if (this.#pedido || this.#listo) return;
    this.#activar(true);
    this.addEventListener('pointerover', this.#traer);
    this.addEventListener('focusin', this.#traer);
    this.addEventListener('click', this.#apuntar);
    for (const tipo of DEDO) this.addEventListener(tipo, this.#posar);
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

  readonly #posar = ({ type, button, target }: PointerEvent): void => {
    this.#posado = type === 'pointerdown' && button === 0 && target instanceof Element ? target : null;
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
        // Sigue abajo: es un arrastre que ya ha empezado, y pinta desde donde se posó.
        this.#posado?.dispatchEvent(
          new PointerEvent('pointerdown', { bubbles: true, isPrimary: true, buttons: 1 }),
        );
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
    for (const tipo of DEDO) this.removeEventListener(tipo, this.#posar);
  }
}

if (customElements.get('ed-bytes') === undefined) customElements.define('ed-bytes', Bytes);
