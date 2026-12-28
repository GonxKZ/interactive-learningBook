// Lo que usan todos los pases.
import type { Final, Funcion, Instruccion } from './ir.ts';

export const sinPhi = (i: Instruccion): boolean => i.operacion !== 'phi';

// region: fallar
/** Dividir entre un número que ya se sabe solo falla con el 0 y el −1. */
export function puedeFallar(i: Instruccion): boolean {
  if (i.falla === null) return false;
  const entre = i.operandos[1] ?? '';
  const divide = i.operacion === 'div_e' || i.operacion === 'mod_e';
  return !(divide && /^-?\d+$/.test(entre) && !/^(0|-1)$/.test(entre));
}
// endregion

export const operandosDe = (final: Final): string[] => {
  if (final.clase === 'si') return [final.condicion];
  return final.clase === 'devuelve' ? [final.valor] : [];
};

export function cambiaFinal(
  final: Final,
  lee: (operando: string) => string,
): Final {
  if (final.clase === 'si')
    return { ...final, condicion: lee(final.condicion) };
  if (final.clase === 'devuelve')
    return { ...final, valor: lee(final.valor) };
  return final;
}

/** Cambia unos nombres por otros en toda la función. */
export function sustituye(
  funcion: Funcion,
  lee: (operando: string) => string,
): Funcion {
  return {
    ...funcion,
    bloques: funcion.bloques.map((bloque) => ({
      ...bloque,
      instrucciones: bloque.instrucciones.map((i) => ({
        ...i,
        operandos: i.operandos.map(lee),
      })),
      final: cambiaFinal(bloque.final, lee),
    })),
  };
}
