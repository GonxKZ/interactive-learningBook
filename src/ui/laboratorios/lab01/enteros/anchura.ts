/** Los bits del registro, que se cambian sin que cambien los números que había escritos. */
import { leer, patronDe } from '#dominio/laboratorios/lab01/comun/bits.ts';
import type { ConfiguracionDeEnteros } from '#dominio/laboratorios/lab01/enteros/estado.ts';
import type { AnchuraC } from '#dominio/laboratorios/lab01/enteros/lenguaje.ts';

export const ANCHURAS: readonly AnchuraC[] = [8, 16, 32, 64];

/**
 * Una anchura de llegada que valga para esa cuenta, o la misma si no cambia. Quien escribió −5 sigue teniendo −5 con más
 * bits. Con menos se quedan los de abajo.
 */
export function conAnchura(configuracion: ConfiguracionDeEnteros, anchura: AnchuraC): ConfiguracionDeEnteros {
  const { operacion, a, b, signoA, signoB } = configuracion;
  const lugar = ANCHURAS.indexOf(anchura);
  const ensancha = operacion === 'movsx' || operacion === 'movzx';
  // De 64 bits no se ensancha, y de 8 no se recorta: se queda en la anchura de al lado.
  const suya = ensancha && lugar === 3 ? 32 : operacion === 'truncar' && lugar === 0 ? 16 : anchura;
  return {
    ...configuracion,
    anchura: suya,
    a: patronDe(leer(a, configuracion.anchura, signoA), suya),
    b: patronDe(leer(b, configuracion.anchura, signoB), suya),
  };
}
