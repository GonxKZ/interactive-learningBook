/**
 * Las memorias de la tabla del capítulo. Se guarda lo que dan entre todos sus cables, que es lo que publica cada
 * fabricante, y de ahí sale lo que pasa por uno.
 */
export interface Memoria {
  readonly nombre: string;
  readonly cables: number;
  readonly gigabytes: number;
}

export const MEMORIAS = {
  portatil: { nombre: 'RTX 4070 de portátil', cables: 128, gigabytes: 256 },
  rtx4090: { nombre: 'RTX 4090', cables: 384, gigabytes: 1008 },
  rtx5090: { nombre: 'RTX 5090', cables: 512, gigabytes: 1792 },
  v100: { nombre: 'V100', cables: 4096, gigabytes: 900 },
  a100: { nombre: 'A100', cables: 5120, gigabytes: 1555 },
  mi300x: { nombre: 'MI300X', cables: 8192, gigabytes: 5300 },
} as const satisfies Readonly<Record<string, Memoria>>;

/** Bits que pasan por un cable en un nanosegundo, que son miles de millones en un segundo. */
export const porCable = ({ cables, gigabytes }: Pick<Memoria, 'cables' | 'gigabytes'>): number =>
  (gigabytes * 8) / cables;

/** Lo que dan todos juntos, en gigabytes por segundo. Son también los bytes que llegan en un nanosegundo. */
export const caudalDe = (cables: number, bits: number): number => (cables * bits) / 8;

/** La que da algo más parecido, contando en veces. */
export const parecidaA = (gigabytes: number): Memoria => {
  const lejos = (una: Memoria): number => Math.abs(Math.log(una.gigabytes / gigabytes));
  return Object.values<Memoria>(MEMORIAS).reduce((cerca, otra) =>
    lejos(otra) < lejos(cerca) ? otra : cerca,
  );
};
