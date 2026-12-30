/**
 * El reparto por clases de tamaño que comparten AddressSanitizer y MemorySanitizer. Cada clase tiene su
 * propia región de direcciones, cortada en trozos iguales que salen uno detrás de otro; los liberados
 * vuelven a salir empezando por el último.
 */
export interface Clase {
  /** Cuántos trozos ha entregado por primera vez. */
  readonly estrenados: number;
  /** Los liberados, por su número. El último es el primero que sale. */
  readonly libres: readonly number[];
}

/** Por número de clase: la clase K tiene trozos de 16 × K bytes. */
export type Clases = Readonly<Record<number, Clase>>;

export interface Lugar {
  readonly clase: number;
  readonly numero: number;
}

const GRANO = 16;
const CLASE_NUEVA: Clase = { estrenados: 0, libres: [] };

export const claseDe = (bytes: number): number => Math.ceil(bytes / GRANO);
export const bytesDeClase = (clase: number): number => clase * GRANO;

export function coger(clases: Clases, clase: number): { readonly lugar: Lugar; readonly clases: Clases } {
  const suya = clases[clase] ?? CLASE_NUEVA;
  const ultimo = suya.libres.at(-1);
  const nueva: Clase =
    ultimo === undefined
      ? { ...suya, estrenados: suya.estrenados + 1 }
      : { ...suya, libres: suya.libres.slice(0, -1) };
  return {
    lugar: { clase, numero: ultimo ?? suya.estrenados },
    clases: { ...clases, [clase]: nueva },
  };
}

export function dejar(clases: Clases, { clase, numero }: Lugar): Clases {
  const suya = clases[clase] ?? CLASE_NUEVA;
  return { ...clases, [clase]: { ...suya, libres: [...suya.libres, numero] } };
}
