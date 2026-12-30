/**
 * El almacén de registros de un SM y cómo se reparte entre los warps.
 *
 * Un SM está partido en cuatro, y cada parte tiene su planificador y un cuarto de los registros. Un warp se queda en
 * una parte hasta que acaba. Al empezar se le dan de una vez todos los registros que va a usar, en paquetes de 256:
 * ocho para cada uno de sus 32 hilos. Lo que sobra en una parte no se le puede dar a un warp de otra.
 */

/** Lo que hay en un SM de una generación de GPU. */
export interface Sm {
  readonly registros: number;
  /** En cuántas partes iguales está dividido. */
  readonly partes: number;
  readonly warps: number;
  readonly bloques: number;
  /** Bytes de memoria compartida para todos los bloques que haya a la vez. */
  readonly compartida: number;
  /** Bytes que CUDA se queda de la parte de cada bloque, para lo suyo. */
  readonly reservada: number;
}

export const HILOS_POR_WARP = 32;
/** Registros que se dan juntos a un warp. */
export const PAQUETE = 256;
/** La memoria compartida se da a cada bloque de 128 en 128 bytes. */
const TROZO_DE_COMPARTIDA = 128;

/** Un SM de la capacidad de cómputo 8.9, la de la máquina del libro. */
export const ADA: Sm = {
  registros: 65_536,
  partes: 4,
  warps: 48,
  bloques: 24,
  compartida: 100 * 1024,
  reservada: 1024,
};

/** Lo que pide un kernel. */
export interface Pedido {
  /** Registros de cada hilo. */
  readonly registros: number;
  readonly hilosPorBloque: number;
  /** Bytes de memoria compartida de cada bloque. */
  readonly compartida: number;
}

/** Lo que impide que entre un bloque más. */
export type Tope = 'registros' | 'warps' | 'bloques' | 'compartida';

export interface Reparto {
  readonly warpsPorBloque: number;
  /** Registros que se lleva cada warp, ya redondeados. */
  readonly porWarp: number;
  /** Cuántos warps de estos tienen sitio en los registros de una parte. */
  readonly warpsPorParte: number;
  readonly bloques: number;
  readonly warps: number;
  /** Los topes a los que se ha llegado. Puede haber más de uno. */
  readonly topes: readonly Tope[];
}

const redondear = (cantidad: number, paquete: number): number => Math.ceil(cantidad / paquete) * paquete;

/** Los registros que se lleva un warp, con lo que se pierde al redondear. */
export const registrosDelWarp = (porHilo: number): number => redondear(porHilo * HILOS_POR_WARP, PAQUETE);

/** Cuántos bloques caben a la vez en un SM. */
export function repartir({ registros, hilosPorBloque, compartida }: Pedido, sm: Sm): Reparto {
  const warpsPorBloque = Math.ceil(hilosPorBloque / HILOS_POR_WARP);
  const porWarp = registrosDelWarp(registros);
  const warpsPorParte = Math.floor(sm.registros / sm.partes / porWarp);
  const caben: Readonly<Record<Tope, number>> = {
    registros: Math.floor((warpsPorParte * sm.partes) / warpsPorBloque),
    warps: Math.floor(sm.warps / warpsPorBloque),
    bloques: sm.bloques,
    compartida: Math.floor(sm.compartida / (redondear(compartida, TROZO_DE_COMPARTIDA) + sm.reservada)),
  };
  const bloques = Math.min(...Object.values(caben));
  const topes = (['registros', 'warps', 'bloques', 'compartida'] as const).filter(
    (tope) => caben[tope] === bloques,
  );
  return { warpsPorBloque, porWarp, warpsPorParte, bloques, warps: bloques * warpsPorBloque, topes };
}
