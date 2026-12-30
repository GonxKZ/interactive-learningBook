/** Un programa de L que falla y lo que pasa al quitarle líneas. */
import { analizar, interpretar } from '#dominio/lenguaje-l/index.ts';
import type { ClaseDeFallo, Condiciones } from '#dominio/lenguaje-l/index.ts';

/** Lo que se exige para dar por bueno un programa más corto. */
export type Criterio = 'mismo-fallo' | 'cualquier-fallo';

export type Veredicto =
  | { readonly clase: 'no-es-un-programa' }
  | { readonly clase: 'acaba-bien' }
  | {
      readonly clase: 'falla';
      readonly fallo: ClaseDeFallo;
      /** El renglón del programa que se ha ejecutado, contando desde uno. */
      readonly linea: number;
    };

/** Con bastante menos presupuesto que el normal: los casos son pequeños y se ejecutan muchas veces. */
const CONDICIONES: Condiciones = {
  caja: { radio: 1, lado: 100 },
  limites: { presupuesto: 2000, niveles: 200 },
};

/** Analiza el programa y, si es de L, lo ejecuta. */
export function probar(lineas: readonly string[]): Veredicto {
  const { comprobado } = analizar(lineas.join('\n'));
  if (comprobado === null) return { clase: 'no-es-un-programa' };
  const { inicio, principal } = interpretar(comprobado, CONDICIONES);
  const fallo = inicio.fallo ?? principal?.().fallo ?? null;
  if (fallo === null) return { clase: 'acaba-bien' };
  return { clase: 'falla', fallo: fallo.clase, linea: fallo.sitio.linea };
}

/** Si el programa más corto sirve en lugar del anterior. */
export const sirve = (
  veredicto: Veredicto,
  criterio: Criterio,
  objetivo: ClaseDeFallo,
): veredicto is Extract<Veredicto, { readonly clase: 'falla' }> =>
  veredicto.clase === 'falla' && (criterio === 'cualquier-fallo' || veredicto.fallo === objetivo);
