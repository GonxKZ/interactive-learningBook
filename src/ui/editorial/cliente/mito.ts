/**
 * Un mito en marcha: el lector apuesta, se levanta la solapa y la tira de papel en la que va escrita la
 * creencia se rasga. Si está en otra página, espera a que se vea.
 */
import { recomponerTira, rasgarTira } from '../papel/tira.ts';
import { prepararApuesta } from './apuesta.ts';

/** Qué parte de la tira tiene que verse para que se rasgue. */
const A_LA_VISTA = 0.75;

class Mito extends HTMLElement {
  #lista = false;
  #vigia: IntersectionObserver | null = null;

  connectedCallback(): void {
    if (this.#lista) return;
    this.#lista = true;
    prepararApuesta(this, {
      alApostar: ({ lugar, recordada }) => {
        for (const razon of this.querySelectorAll<HTMLElement>('[data-razon]')) {
          razon.toggleAttribute('data-elegida', razon.dataset['razon'] === String(lugar));
        }
        this.#rasgar(!recordada);
      },
      alOlvidar: () => {
        this.#vigia?.disconnect();
        for (const tira of this.#tiras()) recomponerTira(tira);
      },
    });
  }

  disconnectedCallback(): void {
    this.#vigia?.disconnect();
  }

  #tiras(): readonly HTMLElement[] {
    return [...this.querySelectorAll<HTMLElement>('[data-tira]')];
  }

  #rasgar(conMovimiento: boolean): void {
    const semilla = Number(this.dataset['mito']);
    const vigia = new IntersectionObserver(
      (vistas) => {
        for (const { target, isIntersecting } of vistas) {
          if (!isIntersecting || !(target instanceof HTMLElement)) continue;
          vigia.unobserve(target);
          rasgarTira(target, semilla, conMovimiento);
        }
      },
      { threshold: A_LA_VISTA },
    );
    this.#vigia?.disconnect();
    this.#vigia = vigia;
    for (const tira of this.#tiras()) vigia.observe(tira);
  }
}

if (customElements.get('ed-mito') === undefined) customElements.define('ed-mito', Mito);
