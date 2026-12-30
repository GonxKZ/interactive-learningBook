/** Lo que dice la mesa de un proyecto, con el mismo formato con el que se lee de los compiladores. */
import { bytecodeDeLlamada } from '#dominio/laboratorios/lab06/una-copia-por-tipo/copias.ts';
import { copiasDe, copiasEnlazadas } from '#dominio/laboratorios/lab06/una-copia-por-tipo/estado.ts';
import type { CopiaHecha } from '#dominio/laboratorios/lab06/una-copia-por-tipo/estado.ts';
import { motor } from '#dominio/laboratorios/lab06/una-copia-por-tipo/motor.ts';
import type { Uso } from '#dominio/laboratorios/lab06/una-copia-por-tipo/tipos.ts';

export interface Proyecto {
  /** «1 _Z6maximoIiET_S0_S0_»: el archivo y el símbolo. */
  readonly archivos: readonly string[];
  readonly programa: readonly string[];
  readonly rust: readonly string[];
  /** Las instrucciones de cada llamada de Java, en el orden en que se escribieron. */
  readonly java: readonly string[];
}

export function proyectoDe(usos: readonly Uso[]): Proyecto {
  let estado = motor.iniciar({ compiladores: ['cpp', 'rust', 'java'], usos });
  for (let accion = motor.siguiente(estado); accion !== null; accion = motor.siguiente(estado)) {
    ({ estado } = motor.reducir(estado, accion));
  }
  const simbolos = (copias: readonly CopiaHecha[]): readonly string[] =>
    copias
      .map(({ archivo, copia }) => (archivo === null ? copia.simbolo : `${archivo} ${copia.simbolo}`))
      .toSorted();
  return {
    archivos: simbolos(copiasDe(estado, 'cpp')),
    programa: simbolos(copiasEnlazadas(estado, 'cpp')),
    rust: simbolos(copiasEnlazadas(estado, 'rust')),
    java: usos.map(({ tipo }) => bytecodeDeLlamada(tipo).join('; ')),
  };
}
