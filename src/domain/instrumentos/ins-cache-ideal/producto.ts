/** El producto de dos matrices de 16 × 16 `double`, partido en teselas, y qué líneas toca cada multiplicación. */
import type { ConfiguracionDeCache } from '#dominio/laboratorios/lab02/comun/cache.ts';

export const LADO = 16;
export const POR_LINEA = 8;
export const LINEAS_DE_CADA_UNA = (LADO * LADO) / POR_LINEA;
export const MULTIPLICACIONES = LADO ** 3;
/** Cuántas multiplicaciones se hacen en cada paso. */
export const POR_PASO = LADO * LADO;

export const TESELAS = [2, 4, 8, 16] as const;
export type Tesela = (typeof TESELAS)[number];
export const CABIDAS = [8, 16, 32, 64] as const;
/** Cuántas líneas caben en la caché. */
export type Cabida = (typeof CABIDAS)[number];

export const MATRICES = ['a', 'b', 'c'] as const;
export type Matriz = (typeof MATRICES)[number];

const TAMANO_DE_LINEA = 64;

/** Una sola fila de huecos: cualquier línea puede ir a cualquiera, y sale la que lleva más sin usarse. */
export const cacheDe = (cabida: Cabida): ConfiguracionDeCache => ({
  niveles: [
    {
      nombre: 'La caché',
      bytes: cabida * TAMANO_DE_LINEA,
      vias: cabida,
      bytesPorLinea: TAMANO_DE_LINEA,
      reemplazo: 'lru',
      escritura: 'diferida',
      reservaEnEscritura: true,
    },
  ],
  semilla: 1,
  clasificar: false,
});

export interface Multiplicacion {
  readonly i: number;
  readonly j: number;
  readonly k: number;
}

const tramo = (desde: number, tesela: number): readonly number[] =>
  Array.from({ length: tesela }, (_, i) => desde + i);
const comienzos = (tesela: number): readonly number[] =>
  Array.from({ length: LADO / tesela }, (_, i) => i * tesela);

function enOrden(tesela: Tesela): readonly Multiplicacion[] {
  const cada = comienzos(tesela);
  return cada.flatMap((i1) =>
    cada.flatMap((j1) =>
      cada.flatMap((k1) =>
        tramo(i1, tesela).flatMap((i) =>
          tramo(j1, tesela).flatMap((j) => tramo(k1, tesela).map((k) => ({ i, j, k }))),
        ),
      ),
    ),
  );
}

const ORDENES: Readonly<Record<Tesela, readonly Multiplicacion[]>> = {
  2: enOrden(2),
  4: enOrden(4),
  8: enOrden(8),
  16: enOrden(16),
};

/** Las 4096, en el orden de los seis bucles: primero se elige tesela y dentro de ella se va por i, j y k. */
export const ordenDe = (tesela: Tesela): readonly Multiplicacion[] => ORDENES[tesela];

const lugar = (cual: number, fila: number, columna: number): number =>
  (cual * LADO * LADO + fila * LADO + columna) * (TAMANO_DE_LINEA / POR_LINEA);

/** Los tres números de una multiplicación: a[i][k], b[k][j] y c[i][j], en bytes desde el principio. */
export const sitiosDe = ({ i, j, k }: Multiplicacion): readonly [number, number, number] => [
  lugar(0, i, k),
  lugar(1, k, j),
  lugar(2, i, j),
];

/** De qué matriz es una línea. */
export const matrizDe = (linea: number): Matriz => {
  if (linea < LINEAS_DE_CADA_UNA) return 'a';
  return linea < 2 * LINEAS_DE_CADA_UNA ? 'b' : 'c';
};
