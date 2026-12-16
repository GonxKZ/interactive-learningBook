/**
 * Elemento que se mueve con un resorte y puede cambiar de destino en cualquier momento.
 *
 * El movimiento se calcula entero al empezar y se entrega al navegador como fotogramas de `translate`,
 * `scale` y `opacity`, que se reproducen sin ocupar el hilo principal. Al cambiar de destino se
 * pregunta al resorte la posición y la velocidad exactas de ese instante y se sigue desde ahí: no hay
 * saltos ni frenazos.
 */
import { duracion, evaluar, RESORTES } from '#dominio/fisica/resorte.ts';
import type { EstadoDeResorte, Resorte } from '#dominio/fisica/resorte.ts';

export interface Postura {
  /** Desplazamiento en píxeles respecto a su sitio. */
  readonly x: number;
  readonly y: number;
  readonly escala: number;
  readonly opacidad: number;
}

export const EN_SU_SITIO: Postura = { x: 0, y: 0, escala: 1, opacidad: 1 };

type Canal = keyof Postura;
const CANALES = ['x', 'y', 'escala', 'opacidad'] as const satisfies readonly Canal[];
/** Distancia que ya no se aprecia en cada canal. */
const UMBRALES: Readonly<Record<Canal, number>> = { x: 0.25, y: 0.25, escala: 0.001, opacidad: 0.004 };
const MUESTRAS_POR_SEGUNDO = 60;
const FUNDIDO_SIN_MOVIMIENTO = 120;

const sinVelocidad: Postura = { x: 0, y: 0, escala: 0, opacidad: 0 };

function porCanal(calcular: (canal: Canal) => number): Postura {
  return { x: calcular('x'), y: calcular('y'), escala: calcular('escala'), opacidad: calcular('opacidad') };
}

function fotograma({ x, y, escala, opacidad }: Postura): Keyframe {
  return { translate: `${x}px ${y}px`, scale: String(escala), opacity: Math.min(1, Math.max(0, opacidad)) };
}

export function prefiereMenosMovimiento(): boolean {
  return matchMedia('(prefers-reduced-motion: reduce)').matches;
}

interface Vuelo {
  readonly animacion: Animation;
  readonly destino: Postura;
  readonly partida: Readonly<Record<Canal, EstadoDeResorte>>;
  readonly resorte: Resorte;
}

export class Movil {
  readonly #elemento: HTMLElement | SVGElement;
  #reposo: Postura;
  #vuelo: Vuelo | null = null;

  constructor(elemento: HTMLElement | SVGElement, inicial: Partial<Postura> = {}) {
    this.#elemento = elemento;
    this.#reposo = { ...EN_SU_SITIO, ...inicial };
    this.#aplicar(this.#reposo);
  }

  /** Dónde está en este instante. */
  get postura(): Postura {
    const vuelo = this.#vuelo;
    if (vuelo === null) return this.#reposo;
    return porCanal((canal) => vuelo.destino[canal] + this.#estado(vuelo, canal).distancia);
  }

  /** A qué velocidad va, en unidades por segundo. */
  get velocidad(): Postura {
    const vuelo = this.#vuelo;
    return vuelo === null ? sinVelocidad : porCanal((canal) => this.#estado(vuelo, canal).velocidad);
  }

  /** Lo coloca sin animar: mientras un dedo lo arrastra, manda el dedo. */
  fijar(postura: Partial<Postura>): void {
    const actual = this.postura;
    this.#detener();
    this.#reposo = { ...actual, ...postura };
    this.#aplicar(this.#reposo);
  }

  /**
   * Lo lleva a otra postura. Si ya se movía, continúa desde donde está y con la velocidad que lleva,
   * salvo que se indique otra, como la de un dedo al soltar. Se resuelve al llegar o al interrumpirse.
   */
  async hacia(
    destino: Partial<Postura>,
    opciones: { readonly resorte?: Resorte; readonly velocidad?: Partial<Postura> } = {},
  ): Promise<void> {
    const resorte = opciones.resorte ?? RESORTES.desplazamiento;
    const desde = this.postura;
    const velocidad = { ...this.velocidad, ...opciones.velocidad };
    const final: Postura = { ...(this.#vuelo?.destino ?? this.#reposo), ...destino };
    this.#detener();
    this.#reposo = final;
    this.#aplicar(final);

    if (prefiereMenosMovimiento()) {
      if (desde.opacidad === final.opacidad) return;
      const fundido = this.#elemento.animate(
        { opacity: [desde.opacidad, final.opacidad] },
        { duration: FUNDIDO_SIN_MOVIMIENTO },
      );
      await fundido.finished.catch(() => undefined);
      return;
    }

    const partida = {
      x: { distancia: desde.x - final.x, velocidad: velocidad.x },
      y: { distancia: desde.y - final.y, velocidad: velocidad.y },
      escala: { distancia: desde.escala - final.escala, velocidad: velocidad.escala },
      opacidad: { distancia: desde.opacidad - final.opacidad, velocidad: velocidad.opacidad },
    };
    const total = Math.max(...CANALES.map((canal) => duracion(resorte, partida[canal], UMBRALES[canal])));
    if (total === 0) return;

    const tramos = Math.max(2, Math.ceil(total * MUESTRAS_POR_SEGUNDO));
    const fotogramas = Array.from({ length: tramos }, (_, indice) => {
      const t = (indice / tramos) * total;
      return fotograma(porCanal((canal) => final[canal] + evaluar(resorte, partida[canal], t).distancia));
    });
    const animacion = this.#elemento.animate([...fotogramas, fotograma(final)], { duration: total * 1000 });
    const vuelo: Vuelo = { animacion, destino: final, partida, resorte };
    this.#vuelo = vuelo;
    await animacion.finished.catch(() => undefined);
    if (this.#vuelo === vuelo) this.#vuelo = null;
  }

  #estado(vuelo: Vuelo, canal: Canal): EstadoDeResorte {
    const { currentTime } = vuelo.animacion;
    return evaluar(
      vuelo.resorte,
      vuelo.partida[canal],
      typeof currentTime === 'number' ? currentTime / 1000 : 0,
    );
  }

  #detener(): void {
    this.#vuelo?.animacion.cancel();
    this.#vuelo = null;
  }

  #aplicar({ x, y, escala, opacidad }: Postura): void {
    const { style } = this.#elemento;
    style.translate = x === 0 && y === 0 ? '' : `${x}px ${y}px`;
    style.scale = escala === 1 ? '' : String(escala);
    style.opacity = opacidad === 1 ? '' : String(opacidad);
  }
}
