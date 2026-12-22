/**
 * El arranque de `<Ecuacion>`: escribe los rótulos y deja las tiras listas. La cuenta de la fórmula y lo que la
 * mueve se piden la primera vez que alguien se acerca.
 */
import { rotular } from '../ecuacion/rotular.ts';

class Ecuacion extends HTMLElement {
  #pedido = false;
  #figura: HTMLElement | null = null;
  readonly #medida = new ResizeObserver(() => {
    if (this.#figura !== null) rotular(this.#figura);
  });

  connectedCallback(): void {
    const figura = this.querySelector<HTMLElement>('[data-ecuacion]');
    if (figura === null) return;
    this.#figura = figura;
    this.#activar(true);
    this.#medida.observe(figura);
    void document.fonts.ready.then(() => rotular(figura));
    this.addEventListener('pointerover', this.#traer);
    this.addEventListener('focusin', this.#traer);
  }

  disconnectedCallback(): void {
    this.#medida.disconnect();
  }

  #activar(activa: boolean): void {
    this.#figura?.classList.toggle('ec-viva', activa);
    for (const mando of this.querySelectorAll<HTMLInputElement>('input[data-mando]'))
      mando.disabled = !activa;
  }

  readonly #traer = (): void => {
    if (this.#pedido) return;
    this.#pedido = true;
    this.removeEventListener('pointerover', this.#traer);
    this.removeEventListener('focusin', this.#traer);
    void this.#montar().catch(() => {
      // Sin la cuenta no se puede mover nada: la fórmula se queda como en papel, con sus símbolos explicados.
      this.#activar(false);
    });
  };

  async #montar(): Promise<void> {
    const figura = this.#figura;
    if (figura === null) return;
    const [{ montar }, { cargarEcuacion }] = await Promise.all([
      import('../ecuacion/montar.ts'),
      import('../ecuacion/cargar.ts'),
    ]);
    const ecuacion = await cargarEcuacion(figura.dataset['ecuacion'] ?? '');
    if (ecuacion === null) throw new Error('No está la fórmula');
    montar(figura, ecuacion);
  }
}

if (customElements.get('ed-ecuacion') === undefined) customElements.define('ed-ecuacion', Ecuacion);
