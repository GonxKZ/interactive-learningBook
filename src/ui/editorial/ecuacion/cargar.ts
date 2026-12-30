/** La cuenta de cada fórmula, que es código y no se puede escribir en la página. Se pide al tocarla. */
import type { Ecuacion } from '#dominio/explicaciones/ecuacion.ts';

const FORMULAS = import.meta.glob<{ default: Ecuacion }>('/contenido/ecuaciones/*.ts');

export async function cargarEcuacion(id: string): Promise<Ecuacion | null> {
  const modulo = await FORMULAS[`/contenido/ecuaciones/${id}.ts`]?.();
  return modulo?.default ?? null;
}
