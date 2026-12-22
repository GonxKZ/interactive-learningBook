/** Las cachés que usan las escenas y cómo se arregla una que pida el lector. */
import type { Geometria } from '#dominio/laboratorios/lab02/comun/cache.ts';
import { NIVELES_ZEN4 } from '#dominio/laboratorios/lab02/comun/cache.ts';
import { potenciaDeDos } from './numeros.ts';

const [L1D] = NIVELES_ZEN4;

/** La L1 de datos de un núcleo Zen 4: 32 KiB, 8 vías y líneas de 64 bytes. */
export const L1D_ZEN4: Geometria = { bytes: L1D.bytes, vias: L1D.vias, bytesPorLinea: L1D.bytesPorLinea };

/** La caché más parecida a la que se pide con la que este laboratorio sabe trabajar. */
export function normalizarGeometria({ bytes, vias, bytesPorLinea }: Geometria): Geometria {
  const linea = potenciaDeDos(bytesPorLinea, 16, 256);
  const cuantas = potenciaDeDos(vias, 1, 16);
  return {
    bytesPorLinea: linea,
    vias: cuantas,
    bytes: potenciaDeDos(bytes, linea * cuantas, 64 * 1024),
  };
}
