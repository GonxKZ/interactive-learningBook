/**
 * Elemento que se mueve con un resorte y puede cambiar de destino en cualquier momento.
 *
 * El movimiento se calcula entero al empezar y se entrega al navegador como fotogramas, que se reproducen
 * sin ocupar el hilo principal. Al cambiar de destino sigue desde el punto que se está viendo y con la
 * velocidad exacta que lleva en ese instante: no salta ni frena en seco.
 */
import { duracion, evaluar, RESORTES } from '#dominio/fisica/resorte.ts';
import type { EstadoDeResorte, Resorte } from '#dominio/fisica/resorte.ts';

/**
 * Cuánto se aparta un elemento de su sitio. Con los valores de `EN_SU_SITIO` manda la hoja de estilos, así
 * que en un elemento que se mueve no hay que fijar ahí `translate`, `scale` ni `opacity`.
 */
export interface Postura {
  /** Desplazamiento en píxeles. */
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
const MUESTRAS_POR_SEGUNDO = 120;
/** Segundos que dura el cambio de opacidad cuando el lector prefiere que nada se mueva. */
const FUNDIDO = 0.12;
const QUIETO: Postura = { x: 0, y: 0, escala: 0, opacidad: 0 };

function porCanal(calcular: (canal: Canal) => number): Postura {
  return { x: calcular('x'), y: calcular('y'), escala: calcular('escala'), opacidad: calcular('opacidad') };
}

interface Recorrido {
  readonly segundos: number;
  /** Lo que se ve en instantes equidistantes, el primero y el último incluidos. */
  readonly muestras: readonly Postura[];
  readonly velocidadEn: (segundos: number) => Postura;
}

function conResorte(resorte: Resorte, salida: Postura, llegada: Postura, impulso: Postura): Recorrido {
  const partida = (canal: Canal): EstadoDeResorte => ({
    distancia: salida[canal] - llegada[canal],
    velocidad: Number.isFinite(impulso[canal]) ? impulso[canal] : 0,
  });
  const segundos = Math.max(...CANALES.map((canal) => duracion(resorte, partida(canal), UMBRALES[canal])));
  const tramos = Math.ceil(segundos * MUESTRAS_POR_SEGUNDO);
  const muestras = Array.from({ length: tramos }, (_, indice) => {
    const t = (indice / tramos) * segundos;
    const { x, y, escala, opacidad } = porCanal(
      (canal) => llegada[canal] + evaluar(resorte, partida(canal), t).distancia,
    );
    // El resorte puede pasarse. Una escala negativa daría la vuelta al elemento.
    return { x, y, escala: Math.max(0, escala), opacidad: Math.min(1, Math.max(0, opacidad)) };
  });
  return {
    segundos,
    muestras: [...muestras, llegada],
    velocidadEn: (t) => porCanal((canal) => evaluar(resorte, partida(canal), t).velocidad),
  };
}

function sinDesplazarse(salida: Postura, llegada: Postura): Recorrido {
  const muestras = [{ ...llegada, opacidad: salida.opacidad }, llegada];
  return { segundos: FUNDIDO, muestras, velocidadEn: () => QUIETO };
}

/** Los fotogramas de las propiedades que cambian, o `null` si no cambia ninguna. */
function fotogramas(muestras: readonly Postura[], llegada: Postura): PropertyIndexedKeyframes | null {
  const cambia = (canal: Canal): boolean => muestras.some((muestra) => muestra[canal] !== llegada[canal]);
  const propiedades: PropertyIndexedKeyframes = {
    ...((cambia('x') || cambia('y')) && { translate: muestras.map(({ x, y }) => `${x}px ${y}px`) }),
    ...(cambia('escala') && { scale: muestras.map(({ escala }) => String(escala)) }),
    ...(cambia('opacidad') && { opacity: muestras.map(({ opacidad }) => String(opacidad)) }),
  };
  return Object.keys(propiedades).length === 0 ? null : propiedades;
}

const enMarcha = new Set<Animation>();
let preferencia: MediaQueryList | null = null;

/** Si el lector lo pide con algo en movimiento, ese movimiento termina en el acto. */
export function prefiereMenosMovimiento(): boolean {
  if (preferencia === null) {
    preferencia = matchMedia('(prefers-reduced-motion: reduce)');
    preferencia.addEventListener('change', ({ matches }) => {
      if (matches) for (const animacion of enMarcha) animacion.finish();
    });
  }
  return preferencia.matches;
}

interface Vuelo extends Recorrido {
  readonly animacion: Animation;
}

function transcurrido({ animacion: { currentTime }, segundos }: Vuelo): number {
  return typeof currentTime === 'number' ? Math.min(segundos, currentTime / 1000) : 0;
}

export class Movil {
  readonly #elemento: HTMLElement | SVGElement;
  /** Donde está o, si se mueve, adonde va. */
  #destino: Postura = EN_SU_SITIO;
  #vuelo: Vuelo | null = null;

  constructor(elemento: HTMLElement | SVGElement, inicial: Partial<Postura> = {}) {
    this.#elemento = elemento;
    this.#colocar({ ...EN_SU_SITIO, ...inicial });
  }

  /** Cómo se ve en este instante. */
  get postura(): Postura {
    const vuelo = this.#vuelo;
    if (vuelo === null) return this.#destino;
    const { muestras, segundos } = vuelo;
    // Entre dos fotogramas el navegador no sigue la curva: dibuja una recta.
    const lugar = (transcurrido(vuelo) / segundos) * (muestras.length - 1);
    const antes = muestras[Math.floor(lugar)] ?? this.#destino;
    const despues = muestras[Math.ceil(lugar)] ?? this.#destino;
    return porCanal((canal) => antes[canal] + (despues[canal] - antes[canal]) * (lugar % 1));
  }

  /** A qué velocidad va, en unidades por segundo. */
  get velocidad(): Postura {
    const vuelo = this.#vuelo;
    return vuelo === null ? QUIETO : vuelo.velocidadEn(transcurrido(vuelo));
  }

  /** Lo coloca sin animar: mientras un dedo lo arrastra, manda el dedo. */
  fijar(postura: Partial<Postura>): void {
    this.#colocar({ ...this.postura, ...postura });
  }

  /**
   * Lo lleva a otra postura. Si ya se movía, continúa con la velocidad que lleva, salvo que se indique
   * otra, como la de un dedo al soltar. La promesa se cumple al llegar o en cuanto algo lo interrumpe.
   */
  async hacia(
    destino: Partial<Postura>,
    opciones: { readonly resorte?: Resorte; readonly velocidad?: Partial<Postura> } = {},
  ): Promise<void> {
    const salida = this.postura;
    const impulso = { ...this.velocidad, ...opciones.velocidad };
    const llegada = { ...this.#destino, ...destino };
    this.#colocar(llegada);

    const recorrido = prefiereMenosMovimiento()
      ? sinDesplazarse(salida, llegada)
      : conResorte(opciones.resorte ?? RESORTES.desplazamiento, salida, llegada, impulso);
    const propiedades = fotogramas(recorrido.muestras, llegada);
    if (propiedades === null) return;

    const animacion = this.#elemento.animate(propiedades, { duration: recorrido.segundos * 1000 });
    const vuelo: Vuelo = { ...recorrido, animacion };
    this.#vuelo = vuelo;
    enMarcha.add(animacion);
    await animacion.finished.catch(() => undefined);
    enMarcha.delete(animacion);
    if (this.#vuelo === vuelo) this.#vuelo = null;
  }

  #colocar(postura: Postura): void {
    const roto = CANALES.find((canal) => !Number.isFinite(postura[canal]));
    if (roto !== undefined) throw new RangeError(`Postura no válida: ${roto} vale ${postura[roto]}`);
    this.#vuelo?.animacion.cancel();
    this.#vuelo = null;
    this.#destino = postura;
    const { x, y, escala, opacidad } = postura;
    const { style } = this.#elemento;
    style.translate = x === 0 && y === 0 ? '' : `${x}px ${y}px`;
    style.scale = escala === 1 ? '' : String(escala);
    style.opacity = opacidad === 1 ? '' : String(opacidad);
  }
}
