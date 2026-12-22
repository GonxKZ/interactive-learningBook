/**
 * Un banco de una memoria DDR3-1600 (11-11-11), paso a paso.
 *
 * Los tiempos son los que da Micron para esa velocidad, los mismos que usa la lámina de la memoria, y caen dentro de
 * los que resumen Kim y otros (2012, tabla 1). La forma de la tensión en la línea de bit sigue la figura 4 de ese
 * artículo: parte de la mitad, la celda la desvía un poco, el amplificador la lleva al 90 % o al 10 % cuando vence tRCD
 * y la deja en el extremo cuando vence tRAS, y entonces la celda ya vuelve a estar llena.
 */
export const TIEMPOS = {
  /** De abrir la fila a poder leer una columna. */
  tRCD: 13.75,
  /** De pedir la columna al primer dato. */
  CL: 13.75,
  /** Ocho datos seguidos, dos por ciclo de un reloj de 1,25 ns. */
  rafaga: 5,
  /** Cerrar la fila y dejar las líneas a la mitad. */
  tRP: 13.75,
  /** Lo que tiene que estar abierta como poco. */
  tRAS: 35,
} as const;

export type Paso =
  | { readonly orden: 'activar'; readonly fila: number }
  | { readonly orden: 'leer'; readonly columna: number }
  | { readonly orden: 'cerrar' };

export interface Tramo {
  readonly paso: Paso;
  readonly desde: number;
  readonly hasta: number;
}

/** Pone cada orden en el primer instante en que el banco la admite. */
export function programar(pasos: readonly Paso[]): readonly Tramo[] {
  let libre = 0;
  let abierta = 0;
  return pasos.map((paso) => {
    if (paso.orden === 'activar') {
      abierta = libre;
      libre += TIEMPOS.tRCD;
      return { paso, desde: abierta, hasta: libre };
    }
    if (paso.orden === 'leer') {
      const desde = libre;
      // La siguiente se puede pedir en cuanto quepa su ráfaga detrás de esta, sin esperar a que salgan los datos.
      libre += TIEMPOS.rafaga;
      return { paso, desde, hasta: desde + TIEMPOS.CL + TIEMPOS.rafaga };
    }
    const desde = Math.max(libre, abierta + TIEMPOS.tRAS);
    libre = desde + TIEMPOS.tRP;
    return { paso, desde, hasta: libre };
  });
}

export interface EstadoDelBanco {
  /** La que está abierta o cerrándose. */
  readonly fila: number | null;
  /** Tensión de la línea de palabra, de 0 a 1. */
  readonly palabra: number;
  /** Lo que se aparta la línea de bit de la mitad, de 0 a 0,5: hacia arriba si la celda tenía carga. */
  readonly desvio: number;
  /** Carga de una celda que vale 1 en la fila abierta, de 0 a 1. */
  readonly carga: number;
  /** Qué dato de los ocho de la ráfaga está en los contactos; `null` si ninguno. */
  readonly dato: number | null;
}

/** Fracción de la tensión que la celda consigue mover la línea al conectarse. Es pequeña; el valor es nuestro. */
const DELTA = 0.09;
/** Lo que tardan la línea de palabra en subir y la celda en repartir su carga, en nanosegundos. También nuestros. */
const SUBE = 2.5;
const COMPARTE = 6;

function alAbrir(t: number): Pick<EstadoDelBanco, 'palabra' | 'desvio' | 'carga'> {
  const palabra = Math.min(1, t / SUBE);
  if (t < COMPARTE) {
    const reparto = 1 - Math.exp(-Math.max(0, t - 1.2) / 1.1);
    // La celda se vacía en la línea hasta que las dos quedan a la misma tensión.
    return { palabra, desvio: DELTA * reparto, carga: 1 - (0.5 - DELTA) * reparto };
  }
  const desvio =
    t < TIEMPOS.tRCD
      ? DELTA * (0.4 / DELTA) ** ((t - COMPARTE) / (TIEMPOS.tRCD - COMPARTE))
      : 0.5 - 0.1 * Math.exp(-(t - TIEMPOS.tRCD) / ((TIEMPOS.tRAS - TIEMPOS.tRCD) / 4.5));
  return { palabra, desvio, carga: 0.5 + desvio };
}

function datoEnLosContactos(tramos: readonly Tramo[], t: number): number | null {
  const leyendo = tramos.find(
    ({ paso, desde, hasta }) => paso.orden === 'leer' && t >= desde + TIEMPOS.CL && t < hasta,
  );
  return leyendo === undefined ? null : Math.floor(((t - leyendo.desde - TIEMPOS.CL) / TIEMPOS.rafaga) * 8);
}

export function estadoDelBanco(tramos: readonly Tramo[], t: number): EstadoDelBanco {
  const dato = datoEnLosContactos(tramos, t);
  const ultima = tramos.findLast(({ paso, desde }) => paso.orden === 'activar' && desde <= t);
  const reposo = { fila: null, palabra: 0, desvio: 0, carga: 1, dato };
  if (ultima?.paso.orden !== 'activar') return reposo;
  const { desde: abierta } = ultima;
  const { fila } = ultima.paso;
  const cierre = tramos.find(({ paso, desde }) => paso.orden === 'cerrar' && desde > abierta && desde <= t);
  if (cierre === undefined) return { fila, ...alAbrir(t - abierta), dato };
  if (t >= cierre.hasta) return reposo;
  const dt = t - cierre.desde;
  const { desvio, carga } = alAbrir(cierre.desde - abierta);
  return {
    fila,
    palabra: Math.max(0, 1 - dt / SUBE),
    // Primero se aíslan las celdas y luego la línea vuelve a la mitad.
    desvio: desvio * Math.exp(-Math.max(0, dt - SUBE) / 2.4),
    carga,
    dato,
  };
}
