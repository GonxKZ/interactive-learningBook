/**
 * Tocar una columna la abre: sus medidas, que estaban unas encima de otras, se separan de la menor a la mayor. Al pie
 * se dice cuál es la mediana y entre qué valores está.
 */
import { evaluar, RESORTES } from '#dominio/fisica/resorte.ts';
import { LIENZO, medidasEn } from './trazo.ts';
import type { PuntoEnElLienzo } from './trazo.ts';

const calma = matchMedia('(prefers-reduced-motion: reduce)');
/** Píxeles entre dos medidas de una columna abierta, como mucho, y margen que se deja a los lados. */
const [SEPARADAS, MARGEN] = [9, 8];
const ENTRE_COLUMNAS: Readonly<Record<string, number>> = {
  ArrowRight: 1,
  ArrowDown: 1,
  ArrowLeft: -1,
  ArrowUp: -1,
  Home: -Infinity,
  End: Infinity,
};
const SVG = 'http://www.w3.org/2000/svg';
const numeros = (texto = ''): readonly number[] => (texto === '' ? [] : texto.split(' ').map(Number));

interface Punto extends PuntoEnElLienzo {
  readonly trazo: SVGPathElement;
  readonly mediana: number;
  readonly entre: readonly number[];
  readonly raya: SVGPathElement;
  readonly limites: SVGPathElement;
}

class MedicionAbierta extends HTMLElement {
  #columnas: readonly HTMLElement[] = [];
  #puntos: ReadonlyMap<number, readonly Punto[]> = new Map();
  /** Cuánto está abierta cada una, de 0 a 1, y desde cuándo se mueve. */
  readonly #abiertas = new Map<number, { cuanto: number; desde: number; hasta: 0 | 1; empezo: number }>();
  #elegida: number | null = null;
  #leyenda = '';
  #cuadro = 0;

  connectedCallback(): void {
    if (this.#columnas.length > 0) return;
    this.#columnas = [...this.querySelectorAll<HTMLElement>('.md-columna')];
    this.#leyenda = this.querySelector('[data-lo-que-dice]')?.innerHTML ?? '';
    const puntos = new Map<number, Punto[]>();
    for (const trazo of this.querySelectorAll<SVGPathElement>('.md-medidas')) {
      const { columna, x, y, entre, mediana } = trazo.dataset;
      const [raya, limites] = [this.#lupa(trazo), this.#lupa(trazo)];
      limites.dataset['limite'] = '';
      const suyos = puntos.get(Number(columna)) ?? [];
      puntos.set(Number(columna), suyos);
      suyos.push({
        trazo,
        x: Number(x),
        medidas: numeros(y),
        mediana: Number(mediana),
        entre: numeros(entre),
        raya,
        limites,
      });
    }
    this.#puntos = puntos;
    this.classList.add('con-vida');
    for (const [lugar, columna] of this.#columnas.entries()) {
      columna.setAttribute('role', 'button');
      columna.setAttribute('aria-pressed', 'false');
      columna.setAttribute('aria-label', columna.dataset['frase'] ?? '');
      columna.dataset['pieza'] = '';
      columna.tabIndex = lugar === 0 ? 0 : -1;
    }
    this.addEventListener('click', ({ target }) => {
      const columna = target instanceof Element ? target.closest('.md-columna') : null;
      const lugar = this.#columnas.findIndex((una) => una === columna);
      if (lugar !== -1) this.#abrir(lugar === this.#elegida ? null : lugar);
    });
    this.addEventListener('keydown', this.#teclear);
    matchMedia('print').addEventListener('change', ({ matches }) => {
      if (!matches) return;
      this.#abrir(null);
      for (const una of this.#abiertas.values()) una.empezo = -Infinity;
      this.#pintar(performance.now());
    });
    new ResizeObserver(() => {
      this.#pedir();
    }).observe(this);
  }

  #lupa(trazo: SVGPathElement): SVGPathElement {
    const lupa = document.createElementNS(SVG, 'path');
    lupa.setAttribute('class', 'md-lupa');
    trazo.parentElement?.append(lupa);
    return lupa;
  }

  readonly #teclear = (evento: KeyboardEvent): void => {
    if (evento.key === 'Escape' && this.#elegida !== null) {
      this.#abrir(null);
      return;
    }
    const lugar = this.#columnas.findIndex((una) => una === evento.target);
    if (lugar === -1) return;
    if (evento.key === 'Enter' || evento.key === ' ') {
      evento.preventDefault();
      this.#abrir(lugar === this.#elegida ? null : lugar);
      return;
    }
    const salto = ENTRE_COLUMNAS[evento.key];
    if (salto === undefined) return;
    evento.preventDefault();
    const otra = Math.min(this.#columnas.length - 1, Math.max(0, lugar + salto));
    this.#columnas[otra]?.focus();
    this.#abrir(otra);
  };

  #abrir(lugar: number | null): void {
    this.#elegida = lugar;
    const ahora = performance.now();
    if (lugar !== null && !this.#abiertas.has(lugar))
      this.#abiertas.set(lugar, { cuanto: 0, desde: 0, hasta: 1, empezo: ahora });
    for (const [cual, una] of this.#abiertas) {
      const hasta = cual === lugar ? 1 : 0;
      if (una.hasta === hasta && una.cuanto > 0) continue;
      this.#abiertas.set(cual, { cuanto: una.cuanto, desde: una.cuanto, hasta, empezo: ahora });
    }
    for (const [cual, columna] of this.#columnas.entries()) {
      columna.setAttribute('aria-pressed', String(cual === lugar));
      if (lugar !== null) columna.tabIndex = cual === lugar ? 0 : -1;
    }
    this.querySelector('.md-lienzo')?.toggleAttribute('data-abierta', lugar !== null);
    const frase = this.querySelector('[data-lo-que-dice]');
    if (frase !== null) {
      if (lugar === null) frase.innerHTML = this.#leyenda;
      else frase.textContent = this.#columnas[lugar]?.dataset['frase'] ?? '';
    }
    this.#pedir();
  }

  #pedir(): void {
    if (this.#cuadro === 0) this.#cuadro = requestAnimationFrame(this.#pintar);
  }

  readonly #pintar = (ahora: number): void => {
    cancelAnimationFrame(this.#cuadro);
    this.#cuadro = 0;
    const ancho = this.querySelector('.md-lienzo')?.clientWidth ?? 0;
    if (ancho === 0) return;
    let siguen = false;
    for (const [lugar, una] of this.#abiertas) {
      const { distancia, velocidad } = evaluar(
        RESORTES.desplazamiento,
        { distancia: una.desde - una.hasta, velocidad: 0 },
        Math.max(0, ahora - una.empezo) / 1000,
      );
      const parada = calma.matches || (Math.abs(distancia) < 0.002 && Math.abs(velocidad) < 0.02);
      una.cuanto = parada ? una.hasta : una.hasta + distancia;
      siguen ||= !parada;
      this.#dibujar(lugar, una.cuanto, ancho);
      if (parada && una.hasta === 0) this.#abiertas.delete(lugar);
    }
    if (siguen) this.#pedir();
  };

  /** Una columna abierta se corre lo justo para no salirse del papel. */
  #dibujar(lugar: number, abierta: number, ancho: number): void {
    const puntos = this.#puntos.get(lugar) ?? [];
    const unidad = LIENZO / ancho;
    const todas = puntos.reduce((suma, { medidas }) => suma + medidas.length + 2, 0);
    const paso = Math.min(SEPARADAS * unidad, (LIENZO - 2 * MARGEN * unidad) / todas);
    const total = todas * paso;
    const centro = puntos.reduce((suma, { x }) => suma + x, 0) / Math.max(1, puntos.length);
    const medio = Math.min(LIENZO - total / 2, Math.max(total / 2, centro));
    let inicio = medio - total / 2;
    for (const { trazo, x, medidas, mediana, entre, raya, limites } of puntos) {
      const suyo = (medidas.length + 2) * paso;
      const abierto = inicio + suyo / 2;
      inicio += suyo;
      const donde = x + (abierto - x) * abierta;
      const mitad = ((medidas.length + 0.6) / 2) * paso * abierta;
      trazo.setAttribute('d', medidasEn({ x: donde, medidas }, abierta, paso));
      trazo.toggleAttribute('data-abierto', abierta > 0);
      const raya1 = (y: number): string =>
        `M${(donde - mitad).toFixed(1)} ${y}H${(donde + mitad).toFixed(1)}`;
      raya.setAttribute('d', abierta > 0 ? raya1(mediana) : '');
      limites.setAttribute('d', abierta > 0 ? entre.map(raya1).join('') : '');
    }
  }
}

if (customElements.get('es-medicion') === undefined) customElements.define('es-medicion', MedicionAbierta);
