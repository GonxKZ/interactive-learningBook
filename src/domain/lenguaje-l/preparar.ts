/**
 * Un programa listo para ejecutarlo paso a paso.
 *
 * El estado de un motor solo guarda el texto del programa. Lo que se saca de él, el árbol y el código, se
 * calcula una vez y se recuerda aquí: para el mismo texto sale siempre lo mismo.
 */
import { analizar, type Analisis, type ProgramaComprobado } from './analisis.ts';
import { funcionesDe, indexarArbol, type FuncionDelArbol, type LugarEnElArbol } from './arbol.ts';
import type { Nodo } from './ast.ts';
import type { Modulo } from './bytecode.ts';
import { compilar } from './compilador.ts';
import { buscar } from './tablas.ts';

export interface ProgramaPreparado {
  readonly comprobado: ProgramaComprobado;
  readonly lugares: ReadonlyMap<number, LugarEnElArbol>;
  readonly nodo: (id: number) => Nodo;
  readonly funciones: ReadonlyMap<number, FuncionDelArbol>;
  readonly modulo: Modulo;
}

export function prepararComprobado(comprobado: ProgramaComprobado): ProgramaPreparado {
  const lugares = indexarArbol(comprobado.programa);
  return {
    comprobado,
    lugares,
    nodo: (id) => buscar(lugares, id).nodo,
    funciones: funcionesDe(comprobado.programa),
    modulo: compilar(comprobado),
  };
}

export interface Preparacion {
  readonly analisis: Analisis;
  /** `null` si el programa tiene errores. */
  readonly preparado: ProgramaPreparado | null;
}

/** Un lector cambia de programa a cada tecla, y basta con recordar los últimos. */
const RECORDADOS = 8;
const recordados = new Map<string, Preparacion>();

export function preparar(fuente: string): Preparacion {
  const conocida = recordados.get(fuente);
  if (conocida !== undefined) return conocida;
  const analisis = analizar(fuente);
  const { comprobado } = analisis;
  const preparacion = { analisis, preparado: comprobado === null ? null : prepararComprobado(comprobado) };
  const [masAntiguo] = recordados.keys();
  if (recordados.size >= RECORDADOS && masAntiguo !== undefined) recordados.delete(masAntiguo);
  recordados.set(fuente, preparacion);
  return preparacion;
}
