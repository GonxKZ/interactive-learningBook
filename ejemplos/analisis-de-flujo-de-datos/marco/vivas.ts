// Qué variables se pueden leer más adelante.
import { VACIO, escribe, iguales, une } from './conjuntos.ts';
import type { Conjunto } from './conjuntos.ts';
import { esVariable } from './ir.ts';
import type { Analisis } from './marco.ts';

// region: vivas
export const vivas: Analisis<Conjunto> = {
  hacia: 'atras',
  alEmpezar: VACIO,
  enElBorde: VACIO,
  junta: une,
  cruza({ destino, operandos }, despues) {
    const antes = new Set(despues);
    if (destino !== null) antes.delete(destino);
    for (const usado of operandos) if (esVariable(usado)) antes.add(usado);
    return antes;
  },
  iguales,
  escribe,
};
// endregion
