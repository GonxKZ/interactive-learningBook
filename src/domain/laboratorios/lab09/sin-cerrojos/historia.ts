/**
 * Si lo que ha pasado se puede contar como si las operaciones se hubieran hecho de una en una: la definición
 * de linealizable de Herlihy y Wing (1990).
 *
 * Hay que encontrar una fila en la que cada operación devuelva lo que devolvió, y en la que una que acabó
 * antes de que empezara otra vaya delante de ella. Las que no han acabado pueden haber hecho ya su efecto o
 * no, así que se prueban las dos cosas.
 */
import type { Estado, Estructura, Operacion } from './tipos.ts';

export interface EnLaFila {
  readonly hilo: number;
  /** Cuál de las suyas es, contando desde 1. */
  readonly numero: number;
  readonly operacion: Operacion;
  readonly resultado: number | null | undefined;
}

/** Hace una operación sin que nadie moleste: lo que devuelve y cómo queda la estructura. */
function hacer(
  estructura: Estructura,
  valores: readonly number[],
  operacion: Operacion,
): { readonly devuelve: number | null; readonly valores: readonly number[] } {
  const [primero = null, ...resto] = valores;
  switch (operacion.tipo) {
    case 'sacar':
      return { devuelve: primero, valores: resto };
    case 'leer':
      return { devuelve: primero, valores };
    case 'publicar':
      return { devuelve: null, valores: [operacion.valor] };
    case 'meter':
      return {
        devuelve: null,
        valores: estructura === 'pila' ? [operacion.valor, ...valores] : [...valores, operacion.valor],
      };
  }
}

/** Una fila que lo explica todo, o `null` si no hay ninguna. */
export function ponerEnFila({ estructura, inicial, hilos, marcha }: Estado): readonly EnLaFila[] | null {
  const imposibles = new Set<string>();

  /** `hechas` dice cuántas de cada hilo están ya en la fila. */
  const probar = (hechas: readonly number[], valores: readonly number[]): readonly EnLaFila[] | null => {
    if (marcha.every(({ acabadas }, orden) => (hechas[orden] ?? 0) >= acabadas)) return [];
    const clave = `${hechas.join()}|${valores.join()}`;
    if (imposibles.has(clave)) return null;
    for (const [orden, { historia }] of marcha.entries()) {
      const cual = hechas[orden] ?? 0;
      const [suya, operacion] = [historia[cual], hilos[orden]?.[cual]];
      if (suya === undefined || operacion === undefined) continue;
      // Las que habían acabado antes de que esta empezara tienen que estar ya.
      if (!suya.despuesDe.every((acabadas, otro) => (hechas[otro] ?? 0) >= acabadas)) continue;
      const hecho = hacer(estructura, valores, operacion);
      if (suya.resultado !== undefined && suya.resultado !== hecho.devuelve) continue;
      const resto = probar(
        hechas.map((una, otro) => (otro === orden ? una + 1 : una)),
        hecho.valores,
      );
      if (resto !== null) {
        return [{ hilo: orden + 1, numero: cual + 1, operacion, resultado: suya.resultado }, ...resto];
      }
    }
    imposibles.add(clave);
    return null;
  };

  return probar(
    marcha.map(() => 0),
    inicial,
  );
}
