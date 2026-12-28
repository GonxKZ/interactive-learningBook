/** La hoja de las cantidades. Cada una tiene su renglón desde el principio, y las que se quitan se tachan sin borrarlas. */
import type { Estado } from '#dominio/instrumentos/ins-analisis-de-niveles-fortran/motor.ts';
import { leerEntera, quitarUna } from '#dominio/instrumentos/ins-analisis-de-niveles-fortran/niveles.ts';
import type { Definicion } from '#dominio/instrumentos/ins-analisis-de-niveles-fortran/niveles.ts';

export interface Renglon {
  readonly u: number;
  /** Lo que pone, o lo que ponía al tacharlo. `null` si todavía no se ha abierto. */
  readonly definicion: Definicion | null;
  readonly tachada: boolean;
  /** Cuántas cantidades tiene por encima, en la fórmula sin limpiar. */
  readonly fondo: number;
}

/** Las que ya se han quitado, con lo que ponían en ese momento. Se vuelve a limpiar hasta llegar a las que hay. */
function quitadas(todas: readonly Definicion[], quedan: number): ReadonlyMap<number, Definicion> {
  const fuera = new Map<number, Definicion>();
  let ahora = todas;
  while (ahora.length > quedan) {
    const paso = quitarUna(ahora);
    const quitada = ahora.find(({ u }) => u === paso?.quitada);
    if (paso === null || quitada === undefined) break;
    fuera.set(quitada.u, quitada);
    ahora = paso.quedan;
  }
  return fuera;
}

/** Cuántas hay por encima de cada una. Una cantidad solo usa otras que se abrieron después, así que basta una vuelta. */
function fondos(todas: readonly Definicion[]): ReadonlyMap<number, number> {
  const suyos = new Map<number, number>([[0, 0]]);
  for (const { u, operandos } of todas)
    for (const { que } of operandos) if (typeof que === 'number') suyos.set(que, (suyos.get(u) ?? 0) + 1);
  return suyos;
}

export function renglonesDe({ trozos, leidos, lectura: { definiciones } }: Estado): readonly Renglon[] {
  const todas = leerEntera(trozos);
  const fuera = leidos < trozos.length ? new Map<number, Definicion>() : quitadas(todas, definiciones.length);
  const suyos = fondos(todas);
  const puestas = new Map(definiciones.map((definicion) => [definicion.u, definicion]));
  return todas.map(({ u }) => ({
    u,
    definicion: puestas.get(u) ?? fuera.get(u) ?? null,
    tachada: !puestas.has(u) && fuera.has(u),
    fondo: suyos.get(u) ?? 0,
  }));
}
