/**
 * En qué renglón va cada enlace, contando desde abajo, que es donde empieza la pila. Los abiertos van al lado de la
 * ranura que miran, y los cerrados, en los primeros que dejen libres.
 */
import type { ProgramaPreparado, Valor } from '#dominio/lenguaje-l/index.ts';
import { filasDe, programaDe } from './ejecucion.ts';
import type { Estado } from './ejecucion.ts';

export interface Campo {
  readonly nombre: string;
  readonly valor: Valor;
}

/** Los campos de una estructura que guardan una función. Cada uno va en su renglón. */
export function funcionesDentro({ modulo }: ProgramaPreparado, valor: Valor): readonly Campo[] {
  if (typeof valor !== 'object' || valor?.clase !== 'estructura') return [];
  const nombres = modulo.estructuras[valor.numero]?.campos ?? [];
  return valor.campos.flatMap((campo, lugar) =>
    typeof campo === 'object' && campo?.clase === 'clausura'
      ? [{ nombre: nombres[lugar] ?? '', valor: campo }]
      : [],
  );
}

export function colocar(estado: Estado): {
  readonly renglones: number;
  readonly enlaces: readonly number[];
} {
  const preparado = programaDe(estado);
  const deRanura = new Map<number, number>();
  let pila = 0;
  for (const { ranura, valor } of filasDe(estado)) {
    pila += 1 + funcionesDentro(preparado, valor).length;
    deRanura.set(ranura, pila - 1);
  }
  const { celdas } = estado.ejecucion.nucleo;
  const suyos = celdas.map((celda) => (celda.clase === 'abierta' ? deRanura.get(celda.lugar) : undefined));
  const ocupados = new Set(suyos);
  const enlaces = suyos.map((suyo) => {
    if (suyo !== undefined) return suyo;
    let libre = 0;
    while (ocupados.has(libre)) libre += 1;
    ocupados.add(libre);
    return libre;
  });
  return { renglones: Math.max(pila, ...enlaces.map((renglon) => renglon + 1)), enlaces };
}
