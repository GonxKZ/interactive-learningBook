/** Los 64 bits de una entrada, listos para dibujarlos: un bloque por bit, encendido si vale 1. */
import type { Solido, V3 } from '#dominio/montaje/montaje.ts';

export interface Grupo {
  /** Pieza de la lámina a la que pertenecen estos bits. */
  readonly pieza: string;
  readonly alto: number;
  readonly bajo: number;
}

/** De 0 a 255 por bit, con el de más peso a la izquierda. */
export const lucesDe = (valor: bigint, { alto, bajo }: Grupo): Uint8Array =>
  Uint8Array.from({ length: alto - bajo + 1 }, (_, i) =>
    ((valor >> BigInt(alto - i)) & 1n) === 1n ? 255 : 0,
  );

/** Dónde queda el centro de un grupo en una fila de 64 bits centrada en `x`. */
export const centroDe = ({ alto, bajo }: Grupo, x: number, paso: number): number =>
  x + (31.5 - (alto + bajo) / 2) * paso;

export interface Fila {
  readonly id: string;
  readonly valor: bigint;
  /** Cambia cuando cambia el valor, para que el motor vuelva a leer las luces. */
  readonly edicion: number;
  readonly en: V3;
  /** De un bit al siguiente. */
  readonly paso: number;
  readonly lado: number;
}

/** Los bloques de un grupo. El primero es el de más peso, y los demás van hacia la derecha. */
export function bloquesDe(fila: Fila, grupo: Grupo): Solido {
  const { id, valor, edicion, en, paso, lado } = fila;
  return {
    id: `${id}/${grupo.pieza}/bits`,
    pieza: grupo.pieza,
    forma: 'caja',
    en: [en[0] + (31.5 - grupo.alto) * paso, en[1], en[2]],
    mide: [paso * 0.72, lado * 0.5, lado],
    material: 'papel',
    copias: {
      cuantas: [grupo.alto - grupo.bajo + 1, 1, 1],
      paso: [paso, 0, 0],
      luces: lucesDe(valor, grupo),
      edicion,
    },
  };
}
