// Por dónde puede ir un programa y por dónde tiene que pasar siempre.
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

export type Vuelta = Map<string, string | null>;

export function dominadores(
  orden: string[],
  llegan: Map<string, string[]>,
  alAcabarLaVuelta: (tabla: Vuelta) => void = () => undefined,
): Map<string, string> {
  const [entrada = '', ...demas] = orden;
  const inmediato = new Map([[entrada, entrada]]);

  // region: encuentra
  function encuentra(uno: string, otro: string): string {
    let [a, b] = [uno, otro];
    while (a !== b)
      if (orden.indexOf(a) > orden.indexOf(b)) a = de(inmediato, a);
      else b = de(inmediato, b);
    return a;
  }
  // endregion

  // region: vueltas
  let cambia = true;
  while (cambia) {
    cambia = false;
    for (const bloque of demas) {
      const conocidos = de(llegan, bloque).filter((p) =>
        inmediato.has(p),
      );
      const nuevo = conocidos.reduce(encuentra);
      if (inmediato.get(bloque) !== nuevo) cambia = true;
      inmediato.set(bloque, nuevo);
    }
    alAcabarLaVuelta(new Map(inmediato));
  }
  // endregion
  return inmediato;
}

// region: frontera
export function fronteras(
  orden: string[],
  llegan: Map<string, string[]>,
  inmediato: Map<string, string>,
): Map<string, Set<string>> {
  const frontera = new Map(orden.map((b) => [b, new Set<string>()]));
  for (const union of orden) {
    const desde = de(llegan, union).filter((p) => inmediato.has(p));
    if (desde.length < 2) continue;
    for (const anterior of desde)
      for (
        let sube = anterior;
        sube !== de(inmediato, union);
        sube = de(inmediato, sube)
      )
        de(frontera, sube).add(union);
  }
  return frontera;
}
// endregion
