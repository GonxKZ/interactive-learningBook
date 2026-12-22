/** Los registros de los que habla un programa: los únicos que hace falta enseñar. */
import type { Programa } from './ensamblador.ts';
import { destinoDe, fuentesDe } from './instrucciones.ts';
import type { Registro } from './instrucciones.ts';

/**
 * Los que lee, escribe o recibe con un valor inicial, sin `zero`. Primero los enteros y cada banco por
 * número, para que la lista no cambie mientras el programa se ejecuta.
 */
export function registrosNombrados(
  { instrucciones }: Programa,
  iniciales: readonly Registro[] = [],
): readonly Registro[] {
  const usados = instrucciones.flatMap(({ instruccion }) => [
    ...fuentesDe(instruccion),
    ...[destinoDe(instruccion)].filter((destino) => destino !== null),
  ]);
  const todos = [...iniciales, ...usados];
  const numeros = (banco: Registro['banco']): readonly number[] =>
    [...new Set(todos.filter((uno) => uno.banco === banco).map(({ numero }) => numero))].toSorted(
      (a, b) => a - b,
    );
  return [
    ...numeros('x')
      .filter((numero) => numero !== 0)
      .map((numero) => ({ banco: 'x' as const, numero })),
    ...numeros('f').map((numero) => ({ banco: 'f' as const, numero })),
  ];
}
