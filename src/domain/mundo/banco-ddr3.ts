/**
 * Un banco de una memoria DDR3-1600 (11-11-11), paso a paso.
 *
 * Los tiempos son los que da Micron para esa velocidad, los mismos que usa la lámina de la memoria, y caen dentro de
 * los que resumen Kim y otros (2012, tabla 1). La forma de la tensión en la línea de bit sigue la figura 4 de ese
 * artículo: parte de la mitad, la celda la desvía un poco, el amplificador la lleva al 90 % o al 10 % cuando vence tRCD
 * y la deja en el extremo cuando vence tRAS, y entonces la celda ya vuelve a estar llena.
 */
export const TIEMPOS = {
  /** Reloj: 800 MHz, dos datos por ciclo. */
  tCK: 1.25,
  /** De abrir la fila a poder leer una columna. */
  tRCD: 13.75,
  /** De pedir la columna al primer dato. */
  CL: 13.75,
  /** Ocho datos seguidos, dos por ciclo de reloj. */
  rafaga: 5,
  /** Cerrar la fila y dejar las líneas a la mitad. */
  tRP: 13.75,
  /** Lo que tiene que estar abierta como poco. */
  tRAS: 35,
  /** Lo que ocupa una orden de refresco en un chip de 2 Gb. */
  tRFC: 160,
  /** Cada cuánto hace falta una: 64 ms repartidos entre 8192 órdenes. */
  tREFI: 7812.5,
  /** Todas las filas, al menos una vez. */
  retencion: 64e6,
} as const;

export const FILAS = 32768;
export const REFRESCOS = 8192;

export type Paso =
  | { readonly orden: 'activar'; readonly fila: number }
  | { readonly orden: 'leer'; readonly columna: number }
  | { readonly orden: 'cerrar' }
  | { readonly orden: 'esperar'; readonly ns: number };

export interface Tramo {
  readonly paso: Paso;
  readonly desde: number;
  readonly hasta: number;
}

/** Pone cada orden en el primer instante en que el banco la admite. */
export function programar(pasos: readonly Paso[]): readonly Tramo[] {
  const tramos: Tramo[] = [];
  let libre = 0,
    abierta = -Infinity,
    ultimaLectura = -Infinity;
  for (const paso of pasos) {
    switch (paso.orden) {
      case 'activar':
        abierta = libre;
        tramos.push({ paso, desde: libre, hasta: libre + TIEMPOS.tRCD });
        libre += TIEMPOS.tRCD;
        break;
      case 'leer': {
        const desde = Math.max(libre, ultimaLectura + TIEMPOS.rafaga);
        tramos.push({ paso, desde, hasta: desde + TIEMPOS.CL + TIEMPOS.rafaga });
        ultimaLectura = desde;
        libre = desde + TIEMPOS.rafaga;
        break;
      }
      case 'cerrar': {
        const desde = Math.max(libre, abierta + TIEMPOS.tRAS);
        tramos.push({ paso, desde, hasta: desde + TIEMPOS.tRP });
        libre = desde + TIEMPOS.tRP;
        break;
      }
      case 'esperar':
        tramos.push({ paso, desde: libre, hasta: libre + paso.ns });
        libre += paso.ns;
    }
  }
  return tramos;
}

export interface EstadoDelBanco {
  readonly fase: 'en reposo' | 'comparte' | 'amplifica' | 'abierta' | 'cierra';
  readonly fila: number | null;
  /** Tensión de la línea de palabra, de 0 a 1. */
  readonly palabra: number;
  /** Lo que se aparta la línea de bit de la mitad, de 0 a 0,5: hacia arriba si la celda tenía carga. */
  readonly desvio: number;
  /** Carga de una celda que vale 1 en la fila abierta, de 0 a 1. */
  readonly carga: number;
  /** Columna que se está leyendo y por dónde va: 0 sale del amplificador, 1 está en los contactos. */
  readonly columna: number | null;
  readonly avance: number;
  /** Ráfaga: qué dato de los ocho está en los contactos; `null` si ninguno. */
  readonly dato: number | null;
}

/** Fracción de la tensión que la celda consigue mover la línea al conectarse. Es pequeña; el valor es nuestro. */
const DELTA = 0.09;
const SUBE = 2.5;
const COMPARTE = 6;

function tensionAlAbrir(t: number): { palabra: number; desvio: number; carga: number } {
  const palabra = Math.min(1, Math.max(0, t / SUBE));
  if (t < COMPARTE) {
    const reparto = 1 - Math.exp(-Math.max(0, t - 1.2) / 1.1);
    // La celda se vacía en la línea hasta que las dos quedan a la misma tensión.
    return { palabra, desvio: DELTA * reparto, carga: 1 - (0.5 - DELTA) * reparto };
  }
  const desvio =
    t < TIEMPOS.tRCD
      ? DELTA * (0.4 / DELTA) ** ((t - COMPARTE) / (TIEMPOS.tRCD - COMPARTE))
      : 0.5 - 0.1 * Math.exp(-(t - TIEMPOS.tRCD) / ((TIEMPOS.tRAS - TIEMPOS.tRCD) / 4.5));
  return { palabra: 1, desvio, carga: 0.5 + desvio };
}

export function estadoDelBanco(tramos: readonly Tramo[], t: number): EstadoDelBanco {
  let fila: number | null = null,
    abierta = 0,
    cerrada = -Infinity;
  let columna: number | null = null,
    avance = 0,
    dato: number | null = null;
  for (const { paso, desde, hasta } of tramos) {
    if (desde > t) break;
    if (paso.orden === 'activar') {
      fila = paso.fila;
      abierta = desde;
      cerrada = Infinity;
    }
    if (paso.orden === 'cerrar') cerrada = desde;
    if (paso.orden === 'leer' && t < hasta) {
      columna = paso.columna;
      avance = Math.min(1, (t - desde) / TIEMPOS.CL);
      dato =
        t >= desde + TIEMPOS.CL
          ? Math.min(7, Math.floor(((t - desde - TIEMPOS.CL) / TIEMPOS.rafaga) * 8))
          : null;
    }
  }
  if (fila === null || t >= cerrada + TIEMPOS.tRP) {
    return { fase: 'en reposo', fila: null, palabra: 0, desvio: 0, carga: 1, columna, avance, dato };
  }
  const abierto = tensionAlAbrir(Math.min(t, cerrada) - abierta);
  if (t >= cerrada) {
    const dt = t - cerrada;
    return {
      fase: 'cierra',
      fila,
      palabra: Math.max(0, 1 - dt / SUBE),
      carga: abierto.carga,
      desvio: abierto.desvio * Math.exp(-Math.max(0, dt - SUBE) / 2.4),
      columna,
      avance,
      dato,
    };
  }
  const dt = t - abierta;
  return {
    fase: dt < COMPARTE ? 'comparte' : dt < TIEMPOS.tRCD ? 'amplifica' : 'abierta',
    fila,
    ...abierto,
    columna,
    avance,
    dato,
  };
}

/**
 * Lo que queda en un condensador `ns` nanosegundos después de llenarlo. La norma pide que a los 64 ms aún se
 * lea bien; cuánto aguanta cada celda cambia de una a otra. Aquí van las de una celda floja, inventada, que
 * a los 64 ms conserva dos tercios.
 */
export const cargaTras = (ns: number): number => (2 / 3) ** (ns / TIEMPOS.retencion);

/** Cuánto hace que se refrescó una fila, si se refrescan por turno: 8.192 órdenes de cuatro filas cada 64 ms. */
export function desdeElRefresco(fila: number, ns: number): number {
  const turno = Math.floor(fila / (FILAS / REFRESCOS)) * TIEMPOS.tREFI;
  const vuelta = REFRESCOS * TIEMPOS.tREFI;
  return (((ns - turno) % vuelta) + vuelta) % vuelta;
}
