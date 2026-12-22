/** Qué números toca cada vuelta de un programa, y para qué. */
import type { Letras, Programa } from './programa.ts';

/**
 * Las matrices de los dos programas. `S` son los parecidos de la atención, de posiciones por posiciones, y `R` lo
 * que se va sabiendo de cada consulta: el mayor parecido hasta ahora y la suma.
 */
export type Matriz = 'A' | 'B' | 'C' | 'Q' | 'K' | 'V' | 'S' | 'R' | 'O';

/**
 * `lee` y `modifica` necesitan el número delante, así que hay que traerlo si no está. `crea` escribe uno nuevo sin
 * mirar el que hubiera, y no hace falta traer nada. Los modificados y los creados hay que devolverlos.
 */
export type Uso = 'lee' | 'modifica' | 'crea';

export type Tocar = (matriz: Matriz, fila: number, columna: number, uso: Uso) => void;

/** Filas y columnas de cada matriz que usa un programa. */
export function matricesDe(
  programa: Programa,
): readonly { readonly matriz: Matriz; readonly filas: number; readonly columnas: number }[] {
  if (programa.que === 'producto') {
    const { lado } = programa;
    return (['A', 'B', 'C'] as const).map((matriz) => ({ matriz, filas: lado, columnas: lado }));
  }
  const { posiciones: filas, ancho: columnas, manera } = programa;
  return [
    ...(['Q', 'K', 'V'] as const).map((matriz) => ({ matriz, filas, columnas })),
    ...(manera === 'guardada' ? [{ matriz: 'S' as const, filas, columnas: filas }] : []),
    { matriz: 'R', filas, columnas: 2 },
    { matriz: 'O', filas, columnas },
  ];
}

/** Las columnas de `R`. */
export const MAYOR = 0;
export const SUMA = 1;

/** Toca, en orden, los números que usa una vuelta. */
export function tocarLosDe(programa: Programa, { i, j, k }: Letras, tocar: Tocar): void {
  if (programa.que === 'producto') {
    tocar('A', i, k, 'lee');
    tocar('B', k, j, 'lee');
    tocar('C', i, j, 'modifica');
    return;
  }
  const { ancho, manera } = programa;
  const deLaFila = (matriz: Matriz, fila: number, uso: Uso): void => {
    for (let columna = 0; columna < ancho; columna += 1) tocar(matriz, fila, columna, uso);
  };
  // La primera clave estrena los totales de su consulta, y las demás los cambian.
  const acumula = j === 0 ? 'crea' : 'modifica';
  if (manera === 'sin-guardar') {
    deLaFila('Q', i, 'lee');
    deLaFila('K', j, 'lee');
    tocar('R', i, MAYOR, acumula);
    tocar('R', i, SUMA, acumula);
    deLaFila('V', j, 'lee');
    deLaFila('O', i, acumula);
    return;
  }
  if (k === 0) {
    // El mayor de la fila se va apuntando ya: la softmax lo necesita antes de su primera exponencial.
    deLaFila('Q', i, 'lee');
    deLaFila('K', j, 'lee');
    tocar('S', i, j, 'crea');
    tocar('R', i, MAYOR, acumula);
    return;
  }
  if (k === 1) {
    tocar('R', i, MAYOR, 'lee');
    tocar('S', i, j, 'modifica');
    tocar('R', i, SUMA, acumula);
    return;
  }
  tocar('R', i, SUMA, 'lee');
  tocar('S', i, j, 'lee');
  deLaFila('V', j, 'lee');
  deLaFila('O', i, acumula);
}
