/**
 * Lo que hay que escribir en cada programa de C++ para que haya una clase más de partícula. No es una
 * estimación: son los trozos marcados con `region: brasa` en `ejemplos/cinco-arquitecturas/pecera/`, y
 * `pruebas/lab10/arquitecturas/costuras.prueba.ts` los cuenta y los compara con estos.
 */
import type { IdPrograma } from './disposicion.ts';

export interface Costura {
  /** Líneas de código que se añaden, sin contar las que solo cierran una llave. */
  readonly lineas: number;
  /** En cuántos sitios distintos del programa. */
  readonly sitios: number;
}

export const COSTURAS: Readonly<Record<IdPrograma, Costura>> = {
  objetos: { lineas: 5, sitios: 2 },
  tabla: { lineas: 3, sitios: 3 },
  variante: { lineas: 3, sitios: 2 },
  campos: { lineas: 5, sitios: 5 },
  ecs: { lineas: 1, sitios: 1 },
  // La brasa va en las tablas del ECS, así que la mezcla se cambia donde se cambia él.
  mezcla: { lineas: 1, sitios: 1 },
};
