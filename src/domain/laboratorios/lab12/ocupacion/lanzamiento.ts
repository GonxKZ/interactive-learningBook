/** Lo que se le ha mandado a un SM y cómo ha ido. */
import { trabajoDe } from './programa.ts';
import type { Programa } from './programa.ts';
import { PARTES } from './turnos.ts';
import type { Ciclos, EnMarcha } from './turnos.ts';

export interface Puesto {
  readonly programa: Programa;
  /** Registros que usa cada hilo. */
  readonly registros: number;
  /** Bloques que tiene que hacer el SM. */
  readonly bloques: number;
}

/** Un lanzamiento que ha llegado al final. */
export interface Lanzamiento extends Puesto {
  readonly ciclos: number;
  /** Multiplicaciones con suma que han lanzado los warps. Cada una vale por sus 32 hilos. */
  readonly cuentas: number;
  /** En qué se han ido los ciclos de las cuatro partes, sumados. */
  readonly turnos: Ciclos;
}

/** Las cuentas que hacen entre todos los warps. */
export function cuentasDe({ programa, bloques }: Pick<Puesto, 'programa' | 'bloques'>): number {
  const { filas, columnas, pasos } = trabajoDe(programa);
  return bloques * PARTES * filas * columnas * pasos;
}

export function sumarTurnos(partes: readonly Ciclos[]): Ciclos {
  const total = { lanza: 0, lectura: 0, cuenta: 0, cola: 0, nadie: 0 };
  for (const suyos of partes) {
    total.lanza += suyos.lanza;
    total.lectura += suyos.lectura;
    total.cuenta += suyos.cuenta;
    total.cola += suyos.cola;
    total.nadie += suyos.nadie;
  }
  return total;
}

export const resumir = ({ programa, registros, bloques }: Puesto, sm: EnMarcha): Lanzamiento => ({
  programa,
  registros,
  bloques,
  ciclos: sm.ciclo,
  cuentas: sm.lanzadas.cuenta,
  turnos: sumarTurnos(sm.partes),
});

/** Cuentas que salen en cada ciclo, entre las cuatro partes. Como mucho, cuatro. */
export const ritmoDe = ({ cuentas, ciclos }: Lanzamiento): number => cuentas / ciclos;
