/**
 * Un bucle en el que la GPU calcula con todos los datos y la CPU cambia unos cuantos antes de la vuelta siguiente. Los tiempos
 * son los medidos en el capítulo con 256 MiB, en milisegundos.
 */
export const MANERAS = ['copiar', 'fallos', 'prefetch'] as const;
export type Manera = (typeof MANERAS)[number];
/** Lo que cambia la CPU en cada vuelta. */
export const CAMBIOS = ['nada', 'una', 'todo'] as const;
export type Cambio = (typeof CAMBIOS)[number];

export interface Encargo {
  readonly manera: Manera;
  readonly mib: number;
  readonly cambia: Cambio;
}

export const VUELTAS = 3;
const MEDIDO_CON = 256;
const EN_MS = {
  /** `cudaMemcpy` de los 256 MiB, desde memoria fijada. */
  subir: 20.7,
  /** Una copia suelta de una página. */
  subirUna: 0.0118,
  calcular: 2.5,
  prefetch: 65.1,
  /** El primer kernel, con todas las páginas en la CPU. */
  primerKernel: 176.5,
  /** La CPU escribe en todas las páginas, que están en la GPU, y el kernel que viene detrás. */
  tocarTodas: 292.7,
  kernelTrasTodas: 218.1,
  /** Lo mismo con una sola. */
  tocarUna: 0.21,
  kernelTrasUna: 3.25,
} as const;

export type Clase = 'copiar' | 'fallos' | 'calcular';
export interface Rato {
  readonly clase: Clase;
  /** Quién lo está haciendo o lo está esperando. */
  readonly quien: 'CPU' | 'GPU';
  readonly ms: number;
}

/** Los ratos de una vuelta, uno detrás de otro. */
export function vuelta({ manera, mib, cambia }: Encargo, cual: number): readonly Rato[] {
  const veces = mib / MEDIDO_CON;
  const calcular: Rato = { clase: 'calcular', quien: 'GPU', ms: EN_MS.calcular * veces };
  /** Un kernel que se para a esperar páginas: lo que tarda de más es atender fallos. */
  const conFallos = (dura: number): readonly Rato[] => [
    { clase: 'fallos', quien: 'GPU', ms: dura - calcular.ms },
    calcular,
  ];
  const copia = (ms: number): readonly Rato[] => [{ clase: 'copiar', quien: 'CPU', ms }, calcular];
  const primera = cual === 0;
  if (!primera && cambia === 'nada') return [calcular];
  if (manera === 'copiar') return copia(primera || cambia === 'todo' ? EN_MS.subir * veces : EN_MS.subirUna);
  if (!primera && cambia === 'una')
    return [
      { clase: 'fallos', quien: 'CPU', ms: EN_MS.tocarUna },
      // Lo que se alarga el kernel por una página no depende de cuántas haya.
      { clase: 'fallos', quien: 'GPU', ms: EN_MS.kernelTrasUna - EN_MS.calcular },
      calcular,
    ];
  const trae: readonly Rato[] = primera
    ? []
    : [{ clase: 'fallos', quien: 'CPU', ms: EN_MS.tocarTodas * veces }];
  if (manera === 'prefetch') return [...trae, ...copia(EN_MS.prefetch * veces)];
  return [...trae, ...conFallos((primera ? EN_MS.primerKernel : EN_MS.kernelTrasTodas) * veces)];
}

export const dura = (ratos: readonly Rato[]): number => ratos.reduce((suma, { ms }) => suma + ms, 0);

/** La vuelta más larga de las tres maneras: con ella se dibujan todas a la misma escala. */
export const laMasLarga = ({ mib, cambia }: Encargo): number =>
  Math.max(
    ...MANERAS.flatMap((manera) =>
      Array.from({ length: VUELTAS }, (_, cual) => dura(vuelta({ manera, mib, cambia }, cual))),
    ),
  );
