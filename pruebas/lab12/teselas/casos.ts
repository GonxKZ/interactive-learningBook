/** Los productos que se pasan por cachegrind: los de las escenas y alguno de cada orden, con otras mesas. */
import { createHash } from 'node:crypto';
import type { Orden, Producto } from '#dominio/laboratorios/lab12/teselas/programa.ts';

export interface Caso {
  readonly programa: Producto;
  readonly sitio: number;
}

const LADO = 24;
const TESELAS = [1, 2, 3, 4, 6, 8, 12];

const caso = (sitio: number, tesela: number, orden: Orden): Caso => ({
  programa: { que: 'producto', lado: LADO, orden, tesela, grande: 0 },
  sitio,
});

export const CASOS: readonly Caso[] = [
  ...[25, 64, 100, 450].flatMap((sitio) => TESELAS.map((tesela) => caso(sitio, tesela, 'ijk'))),
  ...(['ikj', 'jik', 'jki', 'kij', 'kji'] as const).flatMap((orden) => [
    caso(100, 1, orden),
    caso(100, 8, orden),
    caso(25, 3, orden),
    caso(64, 12, orden),
  ]),
];

/** Si cambian los casos, lo guardado ya no les corresponde. */
export const huellaDeLosCasos = (lista: readonly Caso[]): string =>
  createHash('sha256')
    .update(
      lista
        .map(({ programa, sitio }) => `${sitio} ${programa.orden} ${programa.lado} ${programa.tesela}`)
        .join('\n'),
    )
    .digest('hex');
