/**
 * Las páginas del índice. Los renglones van en columnas del alto de la página, y lo que no cabe sigue en la
 * siguiente: nada se desplaza hacia abajo. Se pasa con las esquinas, con Av Pág y con el dedo.
 */
import { prefiereMenosMovimiento } from '#ui/movimiento/movil.ts';
import { pasarHojas } from './pasar-hojas.ts';
import type { CapasDeHojas } from './pasar-hojas.ts';

export interface PartesDeLasPaginas {
  readonly atras: HTMLButtonElement;
  readonly sigue: HTMLButtonElement;
  readonly numero: HTMLElement;
  readonly hojas: CapasDeHojas;
}

/** Aunque se pasen más, no se ven volar más de estas. */
const HOJAS_A_LA_VEZ = 3;

export class Paginas {
  readonly #partes: PartesDeLasPaginas;
  readonly #medidor = new ResizeObserver(() => {
    this.#medir();
  });
  readonly #escuchadas = new WeakSet<HTMLElement>();
  #columnas: HTMLElement | null = null;
  #actual = 0;
  #cuantas = 1;

  constructor(partes: PartesDeLasPaginas) {
    this.#partes = partes;
    partes.atras.addEventListener('click', () => {
      this.pasar(-1);
    });
    partes.sigue.addEventListener('click', () => {
      this.pasar(1);
    });
    for (const boton of [partes.atras, partes.sigue]) {
      boton.addEventListener('mousedown', (evento) => {
        evento.preventDefault();
      });
    }
  }

  /** Desde aquí se pasan las páginas de estas columnas, que acaban de cambiar. */
  mirar(columnas: HTMLElement): void {
    if (columnas !== this.#columnas) {
      if (this.#columnas !== null) this.#medidor.unobserve(this.#columnas);
      this.#columnas = columnas;
      this.#medidor.observe(columnas);
      this.#escuchar(columnas);
    }
    this.#medir();
  }

  #escuchar(columnas: HTMLElement): void {
    if (this.#escuchadas.has(columnas)) return;
    this.#escuchadas.add(columnas);
    // Pasadas con el dedo, el navegador las deja donde caigan.
    columnas.addEventListener('scrollend', () => {
      if (columnas === this.#columnas) this.#asentar();
    });
    // Con el tabulador se puede llegar a un renglón de otra página.
    columnas.addEventListener('focusin', ({ target }) => {
      if (target !== columnas && target instanceof HTMLElement) this.ensenar(target);
    });
  }

  /** A la primera, porque lo que hay es otra cosa. */
  volver(): void {
    this.#ir(0);
  }

  /** `sentido`: 1, la siguiente; -1, la anterior. */
  pasar(sentido: number): void {
    const antes = this.#actual;
    this.#ir(antes + sentido);
    this.#correr(antes);
  }

  /** Abre el índice por una letra: pasa una hoja o, si está lejos, unas cuantas. */
  abrirPor(letra: HTMLElement | null): void {
    const antes = this.#actual;
    this.ensenar(letra);
    this.#correr(antes);
  }

  #correr(desde: number): void {
    const pasadas = this.#actual - desde;
    if (pasadas === 0 || prefiereMenosMovimiento()) return;
    pasarHojas(this.#partes.hojas, Math.min(HOJAS_A_LA_VEZ, Math.abs(pasadas)), pasadas);
  }

  /** Abre la página en la que está un renglón o una letra. */
  ensenar(renglon: HTMLElement | null | undefined): void {
    if (renglon === undefined || renglon === null || this.#columnas === null) return;
    const suyo = renglon.getBoundingClientRect().left - this.#columnas.getBoundingClientRect().left;
    this.#ir(Math.floor((suyo + this.#columnas.scrollLeft + 1) / this.#avance()));
  }

  /** De una página a la siguiente: lo que se ve y el hueco que hay detrás. */
  #avance(): number {
    if (this.#columnas === null) return 1;
    const hueco = Number.parseFloat(getComputedStyle(this.#columnas).columnGap);
    return Math.max(1, this.#columnas.clientWidth + (Number.isFinite(hueco) ? hueco : 0));
  }

  #medir(): void {
    if (this.#columnas === null) return;
    const hueco = this.#avance() - this.#columnas.clientWidth;
    this.#cuantas = Math.max(1, Math.ceil((this.#columnas.scrollWidth + hueco) / this.#avance() - 0.02));
    this.#ir(this.#actual);
  }

  #asentar(): void {
    if (this.#columnas === null) return;
    this.#ir(Math.round(this.#columnas.scrollLeft / this.#avance()));
  }

  #ir(pagina: number): void {
    this.#actual = Math.min(this.#cuantas - 1, Math.max(0, pagina));
    const { atras, sigue, numero } = this.#partes;
    atras.hidden = this.#actual === 0;
    sigue.hidden = this.#actual === this.#cuantas - 1;
    numero.textContent = this.#cuantas === 1 ? '' : `${this.#actual + 1}/${this.#cuantas}`;
    const donde = this.#actual * this.#avance();
    if (this.#columnas !== null && Math.abs(this.#columnas.scrollLeft - donde) > 1) {
      this.#columnas.scrollLeft = donde;
    }
  }
}
