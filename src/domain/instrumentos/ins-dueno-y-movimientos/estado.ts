/** Un programa a medio ejecutar: hasta dónde se ha llegado y lo que impide seguir. */
import type { Funcion } from '#dominio/laboratorios/lab07/prestamos/lenguaje.ts';
import type { Ejecucion, Paso } from './ejecutar.ts';

/** Algo que el compilador no deja pasar. */
export interface Fallo {
  /** `E0382`, o `null` si `rustc` lo cuenta sin código. */
  readonly codigo: string | null;
  readonly linea: number;
  readonly porque: string;
}

export interface Estado {
  readonly codigo: string;
  readonly funciones: readonly Funcion[];
  readonly ejecucion: Ejecucion;
  readonly fallos: readonly Fallo[];
  /** Lo que está mal escrito, o no se sabe leer aquí. */
  readonly noSeLee: { readonly linea: number; readonly porque: string } | null;
  /** Cuántos pasos se han dado. El último, si no compila, es darse cuenta de ello. */
  readonly dados: number;
}

/** ¿Hay que contar al final que no compila, o que no acaba nunca? */
const quedaAlgo = ({ ejecucion: { final }, fallos, noSeLee }: Omit<Estado, 'dados'>): boolean =>
  noSeLee === null && (fallos.length > 0 || final === 'sin-acabar');
/** Los pasos que tiene la historia entera. */
export const cuantosPasos = (estado: Omit<Estado, 'dados'>): number =>
  estado.ejecucion.pasos.length + (quedaAlgo(estado) ? 1 : 0);
/** El último paso que se ha dado, si es uno del programa. */
export const pasoActual = ({ ejecucion, dados }: Estado): Paso | null => ejecucion.pasos[dados - 1] ?? null;

/** Por qué no se sigue. */
export function porQueSePara({ ejecucion: { final, linea }, fallos }: Omit<Estado, 'dados'>): {
  readonly linea: number;
  readonly fallo: Fallo | null;
} {
  const aqui = final === 'parado' || final === 'vacio' ? linea : null;
  const fallo = fallos.find((uno) => uno.linea === aqui) ?? fallos[0] ?? null;
  return { linea: fallo?.linea ?? linea, fallo };
}
