/** Todas las maneras de ejecutar L que tienen que dar lo mismo. */
import type { Implementacion } from '../anfitrion.ts';
import { interpretar } from '../interprete.ts';
import { interpretarAPasos } from '../interprete-a-pasos.ts';
import { ejecutarEnMaquina } from '../maquina-virtual.ts';
import { analizar, type ProgramaComprobado } from '../analisis.ts';

export const IMPLEMENTACIONES: readonly (readonly [string, Implementacion])[] = [
  ['el intérprete', interpretar],
  ['el intérprete a pasos', interpretarAPasos],
  ['la máquina virtual', ejecutarEnMaquina],
];

/** Un programa sin errores, o una excepción que dice cuáles tiene. */
export function comprobar(fuente: string): ProgramaComprobado {
  const { comprobado, errores } = analizar(fuente);
  if (comprobado === null)
    throw new TypeError(`${errores.map(({ mensaje }) => mensaje).join('\n')}\n${fuente}`);
  return comprobado;
}
