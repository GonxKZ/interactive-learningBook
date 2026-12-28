/**
 * Lo que tarda el kernel que reparte 67 millones de sumas entre varios contadores. Los tiempos son los medidos en el
 * capítulo, y aquí no se calcula ninguno.
 */
export const SUMAS = 2 ** 26;
/** Lo que tarda uno que no suma nada, en milisegundos. */
export const LANZAR = 0.31;

export const SITIOS = ['juntos', 'separados'] as const;
/** Uno detrás de otro en la memoria, o cada uno en su línea. */
export type Sitio = (typeof SITIOS)[number];

interface Medida extends Readonly<Record<Sitio, number>> {
  readonly contadores: number;
}
/** Milisegundos con cada número de contadores. */
export const MEDIDAS: readonly Medida[] = [
  { contadores: 1, juntos: 30.9, separados: 30.9 },
  { contadores: 2, juntos: 30.9, separados: 33.5 },
  { contadores: 4, juntos: 15.5, separados: 17.8 },
  { contadores: 8, juntos: 7.8, separados: 18 },
  { contadores: 32, juntos: 4.8, separados: 4.6 },
  { contadores: 128, juntos: 2.4, separados: 4.2 },
  { contadores: 1024, juntos: 0.6, separados: 2.3 },
  { contadores: 16_384, juntos: 0.3, separados: 2.4 },
  { contadores: 1_048_576, juntos: 0.3, separados: 18.8 },
];
export const ULTIMA = MEDIDAS.length - 1;

export const CARRILES = 32;
/** Una línea son 128 bytes, treinta y dos contadores de cuatro. */
export const EN_UNA_LINEA = 32;
const BYTES = 4;
/** Lo que cabe en la L2. */
export const L2 = 32 * 2 ** 20;

/** Los contadores distintos a los que va un warp entero. */
export const queToca = (contadores: number): number => Math.min(CARRILES, contadores);
/** Las líneas en las que están. */
export const lineasPorWarp = (contadores: number, sitio: Sitio): number =>
  sitio === 'separados' ? queToca(contadores) : Math.ceil(queToca(contadores) / EN_UNA_LINEA);
/** Los bytes que ocupan todos, con lo que se deja en blanco entre uno y otro. */
export const ocupan = (contadores: number, sitio: Sitio): number =>
  contadores * BYTES * (sitio === 'separados' ? EN_UNA_LINEA : 1);
