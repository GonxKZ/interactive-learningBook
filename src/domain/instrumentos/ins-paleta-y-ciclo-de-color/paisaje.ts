/** Un paisaje de 10 × 8 píxeles que solo guarda números, y las dieciséis casillas que dicen de qué color son. */

export const COLUMNAS = 10;
export const LINEAS = 8;
export const CASILLAS = 16;
/** Las primeras casillas son las del río, del tono más oscuro al más claro. */
export const DEL_RIO = 8;

const TIERRA: readonly (readonly number[])[] = [
  [12, 12, 12, 13, 12, 12, 12, 14, 14, 12],
  [12, 13, 12, 12, 12, 8, 12, 14, 14, 12],
  [12, 12, 12, 12, 8, 8, 8, 12, 12, 13],
  [12, 12, 9, 9, 9, 9, 9, 9, 12, 12],
  [15, 15, 15, 11, 15, 10, 10, 10, 10, 10],
];

const enDiagonal = (linea: number): readonly number[] =>
  Array.from({ length: COLUMNAS }, (_, columna) => (columna + linea) % DEL_RIO);

/** Los píxeles, uno detrás de otro. No cambian nunca. */
export const PIXELES: readonly number[] = [
  ...TIERRA.flat(),
  ...Array.from({ length: LINEAS - TIERRA.length }, (_, linea) => enDiagonal(linea)).flat(),
];

const NOMBRES: readonly string[] = [
  'nieve del monte',
  'roca',
  'orilla',
  'ventana encendida',
  'cielo',
  'estrella',
  'luna',
  'árboles',
];

/** Lo que cambia de una imagen a otra: los tonos del río se corren un puesto, o toda la tabla se tiñe de rojo. */
export type Cambio = 'rio' | 'tinte';

export const casillasDe = (cambio: Cambio): number => (cambio === 'rio' ? DEL_RIO : CASILLAS);

/** Cuánto rojo lleva la tabla: de golpe el máximo, y luego se va quitando. */
const ROJO = [0, 3, 2, 1] as const;

export interface Color {
  /** El tono con el que se hizo el dibujo: el de la casilla con ese número. */
  readonly tono: number;
  /** De 0 a 3. */
  readonly rojo: number;
}

/** El color de una casilla después de que la hayan cambiado tantas veces. */
export function colorDe(cambio: Cambio, casilla: number, veces: number): Color {
  if (cambio === 'tinte') return { tono: casilla, rojo: ROJO[veces % ROJO.length] ?? 0 };
  if (casilla >= DEL_RIO) return { tono: casilla, rojo: 0 };
  return { tono: (((casilla - veces) % DEL_RIO) + DEL_RIO) % DEL_RIO, rojo: 0 };
}

export function nombreDe({ tono, rojo }: Color): string {
  const suyo = tono < DEL_RIO ? `agua, tono ${tono}` : (NOMBRES[tono - DEL_RIO] ?? '');
  return rojo === 0 ? suyo : `${suyo}, con rojo ${rojo} de 3`;
}
