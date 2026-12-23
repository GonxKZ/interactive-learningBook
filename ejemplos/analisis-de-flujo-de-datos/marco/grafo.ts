// Por dónde puede ir un programa.
import type { Bloque, Final } from './ir.ts';

/** Una entrada de una tabla que tiene que estar. */
export function de<T>(tabla: Map<string, T>, clave: string): T {
  const valor = tabla.get(clave);
  if (valor === undefined) throw new Error(`falta ${clave}`);
  return valor;
}

// region: flujo
export function sucesores(final: Final): string[] {
  if (final.clase === 'devuelve') return [];
  if (final.clase === 'salta') return [final.a];
  return [final.cierto, final.falso];
}

export function predecesores(bloques: Bloque[]): Map<string, string[]> {
  const llegan = new Map<string, string[]>();
  for (const { nombre } of bloques) llegan.set(nombre, []);
  for (const { nombre, final } of bloques)
    for (const a of sucesores(final)) de(llegan, a).push(nombre);
  return llegan;
}
// endregion

// region: orden
/** Cada bloque, delante de los que vienen después de él. */
export function ordenar(bloques: Bloque[]): string[] {
  const finales = new Map(bloques.map((b) => [b.nombre, b.final]));
  const vistos = new Set<string>();
  const orden: string[] = [];
  function visita(nombre: string): void {
    if (vistos.has(nombre)) return;
    vistos.add(nombre);
    for (const a of sucesores(de(finales, nombre))) visita(a);
    orden.unshift(nombre);
  }
  visita(bloques[0]?.nombre ?? '');
  return orden;
}
// endregion
