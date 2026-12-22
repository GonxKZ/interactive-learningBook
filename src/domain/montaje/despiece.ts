/** Cuándo se aparta cada pieza. El motor y la página hacen la misma cuenta, así que se puede parar entre dos. */
import type { Solido } from './montaje.ts';

/** Los turnos distintos que hay, por orden. Quien no se aparta no cuenta. */
export function turnosDe(solidos: readonly Solido[]): readonly number[] {
  return [...new Set(solidos.flatMap((s) => (s.aparte === undefined ? [] : (s.turno ?? 0))))].sort(
    (a, b) => a - b,
  );
}

/**
 * Cuánto se ha apartado, de 0 a 1, lo que sale en el `puesto` k de n. Se mueve solo entre k/n y (k + 1)/n: cuando
 * una pieza empieza a salir, la anterior ya ha llegado.
 */
export function apartado(despiece: number, puesto: number, cuantos: number): number {
  const t = Math.min(1, Math.max(0, despiece * Math.max(1, cuantos) - puesto));
  return t * t * (3 - 2 * t);
}

export interface ComoSeDespieza {
  readonly eje?: 'x' | 'y' | 'z';
  /** Aire entre una capa y la siguiente, en unidades del montaje. */
  readonly hueco: number;
}

/**
 * Despieza lo que está apilado: cada pieza sube lo bastante para que se vea entera la de debajo. Sale primero la de
 * arriba, que es la que estorba. Respeta lo que ya diga su propio `aparte`.
 */
export function despiezar(
  solidos: readonly Solido[],
  { eje = 'y', hueco }: ComoSeDespieza,
): readonly Solido[] {
  const i = { x: 0, y: 1, z: 2 }[eje];
  const capas = new Map<string, number>();
  for (const solido of solidos) {
    const quien = solido.pieza ?? solido.id;
    capas.set(quien, Math.min(capas.get(quien) ?? Infinity, solido.en[i] ?? 0));
  }
  const orden = [...new Set([...capas.values()].map((v) => Math.round(v * 1e6)))].sort((a, b) => a - b);
  return solidos.map((solido) => {
    if (solido.aparte !== undefined) return solido;
    const puesto = orden.indexOf(Math.round((capas.get(solido.pieza ?? solido.id) ?? 0) * 1e6));
    if (puesto <= 0) return solido;
    const sube = puesto * hueco;
    return {
      ...solido,
      aparte: [eje === 'x' ? sube : 0, eje === 'y' ? sube : 0, eje === 'z' ? sube : 0],
      turno: 1 - puesto / Math.max(1, orden.length - 1),
    };
  });
}
