/** Compara el motor con la referencia en un programa y dice en qué se diferencian. */
import { explorar } from '#dominio/laboratorios/lab09/intercalar/exploracion.ts';
import type { Regla } from '#dominio/laboratorios/lab09/intercalar/ordenes.ts';
import type { Programa } from '#dominio/laboratorios/lab09/intercalar/programa.ts';
import { referenciaDeArm, referenciaDeCpp, referenciaDeMaquina } from './referencia.ts';

export interface Comparacion {
  /** Diferencias entre el motor y la referencia. Tiene que estar vacía. */
  readonly diferencias: readonly string[];
  readonly finales: number;
  readonly conCarrera: boolean;
  /** La letra de la norma prohíbe algún final que RC11 permite, o al revés. */
  readonly normaDistinta: boolean;
  /** ARMv8 permite además finales que necesitan que una lectura se adelante a una escritura. */
  readonly armPermiteMas: boolean;
}

const enLista = (finales: Iterable<string>): string => [...finales].sort().join(' · ');

export function compararPrograma(programa: Programa): Comparacion {
  const motor = (regla: Regla): string => {
    const tabla = explorar(programa, regla);
    return tabla === null ? 'demasiados grafos' : enLista(tabla.finales);
  };
  const cpp = referenciaDeCpp(programa);
  const arm = referenciaDeArm(programa);
  const parejas = [
    ['RC11', motor('cpp'), enLista(cpp.rc11)],
    ['C++20 al pie de la letra', motor('norma'), enLista(cpp.cpp20)],
    ['consistencia secuencial', motor('sc'), enLista(referenciaDeMaquina(programa, false))],
    ['x86-TSO', motor('x86'), enLista(referenciaDeMaquina(programa, true))],
    ['ARMv8', motor('armv8'), enLista(arm.sinVuelta)],
  ] as const;
  return {
    diferencias: parejas.flatMap(([regla, suyo, esperado]) =>
      suyo === esperado ? [] : [`${regla}: el motor da «${suyo}» y la referencia «${esperado}»`],
    ),
    finales: cpp.rc11.size,
    conCarrera: cpp.rc11.has('carrera de datos'),
    normaDistinta: enLista(cpp.cpp20) !== enLista(cpp.rc11),
    armPermiteMas: arm.todos.size > arm.sinVuelta.size,
  };
}
