// Qué asignación puede haber dado su valor a cada variable.
import { VACIO, escribe, iguales, une } from './conjuntos.ts';
import type { Conjunto } from './conjuntos.ts';
import type { Funcion } from './ir.ts';
import type { Analisis } from './marco.ts';

/**
 * Una definición se nombra por su variable y su línea: `s@3`. Las cuentas
 * de en medio, `%4`, solo se escriben en un sitio y no hace falta seguirlas.
 */
export const definiciones = ({
  parametros,
}: Funcion): Analisis<Conjunto> => ({
  // region: definiciones
  hacia: 'delante',
  alEmpezar: VACIO,
  enElBorde: new Set(parametros.map((p) => `${p}@1`)),
  junta: une,
  cruza({ destino, numero }, antes) {
    if (destino === null || destino.startsWith('%')) return antes;
    const despues = new Set(antes);
    for (const definicion of antes)
      if (definicion.startsWith(`${destino}@`)) despues.delete(definicion);
    return despues.add(`${destino}@${numero}`);
  },
  // endregion
  iguales,
  escribe,
});
