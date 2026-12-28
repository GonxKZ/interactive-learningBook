/** Un lienzo de 16 por 8 píxeles y lo que se puede pintar en él. El color 0 es el del papel. */
export const ANCHO = 16;
export const ALTO = 8;
export const PIXELES = ANCHO * ALTO;
/** El lado de una baldosa. En el capítulo son de 64, sobre un lienzo de 2000 por 1500. */
export const BALDOSA = 4;

export type Color = 0 | 1 | 2 | 3 | 4;
export type Lienzo = readonly Color[];
export const EN_BLANCO: Lienzo = Array.from({ length: PIXELES }, () => 0);

export interface Pintura {
  /** «una raya roja», para poder contarlo. */
  readonly nombre: string;
  readonly color: Color;
  /** Los píxeles que toca, de arriba abajo y de izquierda a derecha. */
  readonly sitios: readonly number[];
}

/** Cada renglón es una fila del lienzo, y las almohadillas, lo que se pinta. */
const deDibujo = (nombre: string, color: Color, filas: readonly string[]): Pintura => ({
  nombre,
  color,
  sitios: filas.flatMap((fila, y) =>
    Array.from(fila).flatMap((letra, x) => (letra === '#' ? [y * ANCHO + x] : [])),
  ),
});

/** Se pisan unas a otras a propósito: para deshacer una hay que saber qué había debajo. */
export const PINTURAS: readonly [Pintura, ...Pintura[]] = [
  deDibujo('una raya roja', 1, [
    '................',
    '................',
    '.############...',
    '................',
  ]),
  deDibujo('una onda azul', 2, [
    '....##..........',
    '...#..#.........',
    '..#....#....#...',
    '.#......#..#....',
    '.........##.....',
  ]),
  deDibujo('un cuadro verde', 3, [
    '................',
    '..........####..',
    '..........####..',
    '..........####..',
  ]),
  deDibujo('una raya amarilla', 4, [
    '......#.........',
    '......#.........',
    '......#.........',
    '......#.........',
    '......#.........',
    '......#.........',
    '......#.........',
  ]),
  deDibujo('un marco azul', 2, [
    '................',
    '................',
    '................',
    '................',
    '.######.........',
    '.#....#.........',
    '.######.........',
  ]),
  deDibujo('una raya roja más abajo', 1, [
    '................',
    '................',
    '................',
    '................',
    '................',
    '....###########.',
    '................',
  ]),
];

/** El cubo de pintura, que toca todos. */
export const LLENAR: Pintura = {
  nombre: 'todo de verde',
  color: 3,
  sitios: Array.from({ length: PIXELES }, (_, sitio) => sitio),
};

export const pintar = (lienzo: Lienzo, { color, sitios }: Pintura): Lienzo => {
  const tocados = new Set(sitios);
  return lienzo.map((suyo, sitio) => (tocados.has(sitio) ? color : suyo));
};

const baldosaDe = (sitio: number): number =>
  Math.floor(Math.floor(sitio / ANCHO) / BALDOSA) * (ANCHO / BALDOSA) + Math.floor((sitio % ANCHO) / BALDOSA);
export const lasBaldosas = (sitios: readonly number[]): ReadonlySet<number> => new Set(sitios.map(baldosaDe));
export const enBaldosas = (baldosas: ReadonlySet<number>): readonly number[] =>
  Array.from({ length: PIXELES }, (_, sitio) => sitio).filter((sitio) => baldosas.has(baldosaDe(sitio)));
