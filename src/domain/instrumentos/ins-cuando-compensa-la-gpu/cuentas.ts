/**
 * La misma transformada de Fourier en la CPU y en la GPU, unas cuantas veces seguidas. Los tiempos de la GPU son los medidos
 * en el capítulo, en milisegundos. La CPU no está medida: se elige cuántas operaciones hace por segundo.
 */
export const LADOS = ['cpu', 'gpu'] as const;
export type Lado = (typeof LADOS)[number];

export interface Encargo {
  readonly puntos: number;
  readonly veces: number;
  /** Dónde están los datos antes de empezar, y donde tiene que quedar el resultado. */
  readonly datos: Lado;
  /** Miles de millones de operaciones que hace la CPU cada segundo. */
  readonly deprisa: number;
}

const MEDIDO: ReadonlyMap<number, { readonly sola: number; readonly conCopias: number }> = new Map([
  [256, { sola: 0.011, conCopias: 0.023 }],
  [4096, { sola: 0.014, conCopias: 0.025 }],
  [65_536, { sola: 0.02, conCopias: 0.106 }],
  [1_048_576, { sola: 0.086, conCopias: 1.366 }],
  [16_777_216, { sola: 3.468, conCopias: 23.615 }],
]);
export const PUNTOS: readonly number[] = [...MEDIDO.keys()];

/** Cinco por punto en cada una de sus vueltas, que son tantas como veces se puede partir la señal por la mitad. */
export const operaciones = (puntos: number): number => 5 * puntos * Math.log2(puntos);

/** Lo que cuesta una transformada con los datos ya al lado. */
export const una = (lado: Lado, { puntos, deprisa }: Encargo): number =>
  lado === 'gpu' ? (MEDIDO.get(puntos)?.sola ?? 0) : operaciones(puntos) / (deprisa * 1e6);

/** Lo que cuesta mover los datos de un lado al otro y volver. Lo paga quien no los tiene, y una sola vez. */
export function mudanza(lado: Lado, { puntos, datos }: Encargo): number {
  const medido = MEDIDO.get(puntos);
  return medido === undefined || lado === datos ? 0 : medido.conCopias - medido.sola;
}

/** Lo que habrá tardado ese lado si se para después de unas cuantas, con el resultado en su sitio. */
export const tarda = (lado: Lado, encargo: Encargo, seguidas: number): number =>
  seguidas === 0 ? 0 : mudanza(lado, encargo) + seguidas * una(lado, encargo);

export const acabaAntes = (encargo: Encargo, seguidas: number): Lado =>
  tarda('gpu', encargo, seguidas) < tarda('cpu', encargo, seguidas) ? 'gpu' : 'cpu';

/** Cuántas hay que hacer para que acabe antes la GPU, o `null` si no lo consigue con las del encargo. */
export function desdeCuantas(encargo: Encargo): number | null {
  for (let seguidas = 1; seguidas <= encargo.veces; seguidas += 1)
    if (acabaAntes(encargo, seguidas) === 'gpu') return seguidas;
  return null;
}
