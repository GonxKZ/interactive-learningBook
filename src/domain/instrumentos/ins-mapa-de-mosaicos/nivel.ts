/** Un nivel de 20 × 3 casillas que solo guarda números, y las cuatro teselas que dicen qué se dibuja en cada una. */

/** Los puntos que mide de lado una tesela, y los bytes que ocupa a un bit por punto. */
export const LADO = 8;
export const FILAS = 3;
export const LARGO = 20;
/** Las columnas que se ven, y una más que se queda tapada con lo que va a entrar. */
export const VISTAS = 6;
export const GUARDADAS = VISTAS + 1;

/** Las mismas teselas y casi el mismo mapa que el programa del capítulo. */
const NIVEL: readonly (readonly number[])[] = [
  [0, 1, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0, 1, 0],
  [0, 0, 0, 0, 2, 2, 0, 0, 0, 0, 2, 0, 0, 2, 2, 2, 0, 0, 0, 0],
  [3, 3, 3, 3, 3, 3, 0, 3, 3, 3, 3, 3, 3, 3, 3, 3, 0, 0, 3, 3],
];

/** Lo que hay en una casilla. Al acabarse, el nivel vuelve a empezar. */
export const casillaDe = (fila: number, columna: number): number => NIVEL[fila]?.[columna % LARGO] ?? 0;

export const NOMBRES = ['cielo', 'nube', 'ladrillo', 'hierba'] as const;
export const LADRILLO = 2;
export const HIERBA = 3;

/** Los dos dibujos de cada tesela, línea a línea. */
const DIBUJOS: readonly (readonly [readonly string[], readonly string[]])[] = [
  [
    ['........', '........', '........', '........', '........', '........', '........', '........'],
    ['........', '..#.....', '.###....', '..#.....', '........', '......#.', '........', '........'],
  ],
  [
    ['........', '...##...', '..####..', '.######.', '########', '########', '.######.', '........'],
    ['........', '..##....', '.####.#.', '.######.', '########', '.#######', '..####..', '........'],
  ],
  [
    ['#######.', '#######.', '#######.', '........', '###.####', '###.####', '###.####', '........'],
    ['##..###.', '#..####.', '##..###.', '........', '##..####', '#.#..###', '##..##.#', '........'],
  ],
  [
    ['..#..#..', '.##.##.#', '########', '########', '##.#####', '########', '#####.##', '########'],
    ['.#..#...', '.##.##.#', '########', '########', '##.#####', '########', '#####.##', '########'],
  ],
];

/** Un punto encendido de la tesela, con el dibujo que tenga puesto. */
export const estaEncendido = (tesela: number, dibujo: number, x: number, y: number): boolean =>
  (DIBUJOS[tesela]?.[dibujo % 2]?.[y]?.[x] ?? '.') === '#';
