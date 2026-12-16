/**
 * Resortes con solución exacta. Ver docs/adr/0005-fisica-de-resortes-propia.md
 *
 * Un cuerpo de masa m unido a su objetivo por un resorte de rigidez k y un freno c obedece
 *
 *     m·x″ + c·x′ + k·x = 0
 *
 * donde x es la distancia que falta para llegar. La ecuación tiene solución cerrada, así que se puede
 * preguntar dónde está el cuerpo y a qué velocidad va en cualquier instante sin simular los anteriores.
 * Por eso interrumpir un movimiento no produce saltos: se evalúa el estado actual y se lanza otro
 * resorte desde ahí.
 */

export interface Resorte {
  readonly masa: number;
  readonly rigidez: number;
  readonly amortiguamiento: number;
}

/** Distancia hasta el objetivo y velocidad, en unidades y unidades por segundo. */
export interface EstadoDeResorte {
  readonly distancia: number;
  readonly velocidad: number;
}

/**
 * Resorte descrito por cómo se siente, no por sus constantes.
 *
 * `respuesta` es el periodo natural en segundos: cuánto tarda en reaccionar. `rebote` va de 0, que
 * llega sin pasarse, a casi 1, que oscila mucho.
 */
export function crearResorte(respuesta: number, rebote = 0): Resorte {
  if (!(respuesta > 0) || !(rebote >= 0 && rebote < 1)) {
    throw new RangeError(`Resorte no válido: respuesta ${respuesta}, rebote ${rebote}`);
  }
  const pulsacion = (2 * Math.PI) / respuesta;
  return { masa: 1, rigidez: pulsacion ** 2, amortiguamiento: 2 * (1 - rebote) * pulsacion };
}

/** Los tres movimientos del libro. Elegir entre ellos es decidir cuánto debe notarse el movimiento. */
export const RESORTES = {
  /** Reacción inmediata a un gesto: señalar, pulsar, enfocar. */
  respuesta: crearResorte(0.22),
  /** Cosas que cambian de sitio o de tamaño: paneles, cajones, piezas que se abren. */
  desplazamiento: crearResorte(0.42, 0.06),
  /** Algo que se suelta con impulso y debe sentirse físico. */
  inercia: crearResorte(0.5, 0.22),
} as const satisfies Readonly<Record<string, Resorte>>;

/** Estado del resorte `t` segundos después de soltarlo en `inicial`. */
export function evaluar(resorte: Resorte, inicial: EstadoDeResorte, t: number): EstadoDeResorte {
  const { masa, rigidez, amortiguamiento } = resorte;
  const { distancia: x0, velocidad: v0 } = inicial;
  const freno = amortiguamiento / (2 * masa);
  const discriminante = freno ** 2 - rigidez / masa;
  const decaimiento = Math.exp(-freno * t);

  if (Math.abs(discriminante) < 1e-9 * (rigidez / masa)) {
    const b = v0 + freno * x0;
    return {
      distancia: decaimiento * (x0 + b * t),
      velocidad: decaimiento * (b - freno * (x0 + b * t)),
    };
  }
  if (discriminante < 0) {
    const pulsacion = Math.sqrt(-discriminante);
    const b = (v0 + freno * x0) / pulsacion;
    const coseno = Math.cos(pulsacion * t);
    const seno = Math.sin(pulsacion * t);
    return {
      distancia: decaimiento * (x0 * coseno + b * seno),
      velocidad: decaimiento * ((b * pulsacion - freno * x0) * coseno - (x0 * pulsacion + freno * b) * seno),
    };
  }
  const raiz = Math.sqrt(discriminante);
  const lenta = -freno + raiz;
  const rapida = -freno - raiz;
  const b = (v0 - lenta * x0) / (rapida - lenta);
  const a = x0 - b;
  const terminoLento = a * Math.exp(lenta * t);
  const terminoRapido = b * Math.exp(rapida * t);
  return {
    distancia: terminoLento + terminoRapido,
    velocidad: lenta * terminoLento + rapida * terminoRapido,
  };
}

/** Energía mecánica: elástica más cinética. Con amortiguamiento nunca aumenta. */
export function energia({ masa, rigidez }: Resorte, { distancia, velocidad }: EstadoDeResorte): number {
  return (rigidez * distancia ** 2 + masa * velocidad ** 2) / 2;
}

/**
 * Segundos a partir de los cuales un movimiento se da por terminado aunque no haya llegado. Un resorte
 * que tarda tanto está mal elegido: al cortarlo, salta hasta su destino.
 */
export const DURACION_MAXIMA = 10;

/**
 * Segundos hasta que el movimiento deja de apreciarse: la energía que queda no basta para alejarse del
 * objetivo más que `umbral`.
 */
export function duracion(resorte: Resorte, inicial: EstadoDeResorte, umbral: number): number {
  const reposo = (resorte.rigidez * umbral ** 2) / 2;
  if (energia(resorte, inicial) <= reposo) return 0;
  let enMovimiento = 0;
  let enReposo = 1 / 16;
  while (enReposo < DURACION_MAXIMA && energia(resorte, evaluar(resorte, inicial, enReposo)) > reposo) {
    enMovimiento = enReposo;
    enReposo *= 2;
  }
  if (enReposo >= DURACION_MAXIMA) return DURACION_MAXIMA;
  while (enReposo - enMovimiento > 1 / 1000) {
    const medio = (enMovimiento + enReposo) / 2;
    if (energia(resorte, evaluar(resorte, inicial, medio)) > reposo) enMovimiento = medio;
    else enReposo = medio;
  }
  return enReposo;
}

export interface Trayectoria {
  readonly duracion: number;
  /** Fracción recorrida en instantes equidistantes: empieza en 0, termina en 1 y puede pasarse. */
  readonly progreso: readonly number[];
}

/**
 * Trayectoria muestreada para entregarla al navegador, que la reproduce sin ocupar el hilo principal.
 * `recorrido` es la distancia total con signo y `velocidad` la que se lleva al empezar.
 */
export function muestrear(
  resorte: Resorte,
  recorrido: number,
  velocidad: number,
  umbral: number,
  muestrasPorSegundo = 60,
): Trayectoria {
  const inicial: EstadoDeResorte = { distancia: -recorrido, velocidad };
  const total = duracion(resorte, inicial, umbral);
  if (recorrido === 0 || total === 0) return { duracion: 0, progreso: [0, 1] };
  const tramos = Math.max(2, Math.ceil(total * muestrasPorSegundo));
  const intermedias = Array.from({ length: tramos - 1 }, (_, indice) => {
    const { distancia } = evaluar(resorte, inicial, ((indice + 1) / tramos) * total);
    return 1 + distancia / recorrido;
  });
  return { duracion: total, progreso: [0, ...intermedias, 1] };
}
