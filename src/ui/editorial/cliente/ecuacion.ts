/**
 * El arranque de `<Ecuacion>`: escribe los rótulos y deja las tiras listas. La cuenta de la fórmula y lo que la
 * mueve se piden la primera vez que alguien se acerca.
 */
import type { TironPendiente } from '../ecuacion/montar.ts';
import { rotular } from '../ecuacion/rotular.ts';

/** De dónde se puede tirar. */
const AGARRES = '[data-lamina] [data-simbolo], [data-lamina] [data-vale], .ec-regla';
const DEDO = ['pointerdown', 'pointermove', 'pointerup', 'pointercancel'] as const;

/** Las que han cambiado de tamaño y esperan a que lleguen las letras: con otras, sus símbolos miden otra cosa. */
const esperan = new Set<HTMLElement>();
function rotularLasQueEsperan(): void {
  const cuales = [...esperan];
  esperan.clear();
  rotular(...cuales);
}
/** Una para todas: las que cambian de tamaño a la vez se rotulan a la vez. */
const medida = new ResizeObserver((cambios) => {
  for (const { target } of cambios) if (target instanceof HTMLElement) esperan.add(target);
  if (document.fonts.status === 'loaded') rotularLasQueEsperan();
  else void document.fonts.ready.then(rotularLasQueEsperan);
});

class Ecuacion extends HTMLElement {
  #pedido = false;
  #figura: HTMLElement | null = null;
  /** En un teléfono, el primer toque es a la vez el que pide la cuenta y el que empieza a tirar: se guarda. */
  #tiron: TironPendiente | null = null;

  connectedCallback(): void {
    const figura = this.querySelector<HTMLElement>('[data-ecuacion]');
    if (figura === null) return;
    this.#figura = figura;
    this.#activar(true);
    medida.observe(figura);
    this.addEventListener('pointerover', this.#traer);
    this.addEventListener('focusin', this.#traer);
    for (const tipo of DEDO) this.addEventListener(tipo, this.#guardar);
  }

  disconnectedCallback(): void {
    if (this.#figura === null) return;
    medida.unobserve(this.#figura);
  }

  #activar(activa: boolean): void {
    this.#figura?.classList.toggle('ec-viva', activa);
    for (const mando of this.querySelectorAll<HTMLInputElement>('input[data-mando]'))
      mando.disabled = !activa;
  }

  readonly #guardar = (evento: PointerEvent): void => {
    const { type, target, button, pointerId } = evento;
    if (type === 'pointerdown') {
      if (button !== 0 || !(target instanceof Element) || target.closest(AGARRES) === null) return;
      // El gesto es de la fórmula: si no, el libro pasaría la hoja.
      evento.preventDefault();
      // Con el ratón, sin capturarlo se perdería lo que se tire por fuera de la figura.
      this.setPointerCapture(pointerId);
      this.#tiron = { empieza: evento, sigue: null, acaba: false };
      this.#traer();
    } else if (this.#tiron?.empieza.pointerId === pointerId && !this.#tiron.acaba) {
      this.#tiron = { ...this.#tiron, sigue: evento, acaba: type !== 'pointermove' };
    }
  };

  readonly #traer = (): void => {
    if (this.#pedido) return;
    this.#pedido = true;
    this.removeEventListener('pointerover', this.#traer);
    this.removeEventListener('focusin', this.#traer);
    void this.#montar()
      .catch(() => {
        // Sin la cuenta no se puede mover nada: la fórmula se queda como en papel, con sus símbolos explicados.
        this.#activar(false);
      })
      .finally(() => {
        for (const tipo of DEDO) this.removeEventListener(tipo, this.#guardar);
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
    montar(figura, ecuacion, this.#tiron);
  }
}

if (customElements.get('ed-ecuacion') === undefined) customElements.define('ed-ecuacion', Ecuacion);
