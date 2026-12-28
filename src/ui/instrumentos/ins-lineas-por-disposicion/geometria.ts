/** Las treinta y dos líneas, número a número. Todo sale del estado: aquí solo se junta. */
import {
  BYTES,
  CALIENTES,
  LINEA,
  LINEAS,
  lugarDe,
  lugares,
  PARTICULAS,
  particulasDe,
} from '#dominio/instrumentos/ins-lineas-por-disposicion/disposicion.ts';
import type { Disposicion } from '#dominio/instrumentos/ins-lineas-por-disposicion/disposicion.ts';
import type { Estado } from '#dominio/instrumentos/ins-lineas-por-disposicion/estado.ts';
import type { Suceso } from '#dominio/instrumentos/ins-lineas-por-disposicion/motor.ts';
import { idDeLinea } from '#dominio/instrumentos/ins-lineas-por-disposicion/narracion.ts';

export interface Numero {
  /** Es la x, la y o una de las velocidades de alguien. Los demás solo se usan al pintar. */
  readonly deMover: boolean;
  readonly usado: boolean;
  /** Es de la partícula que se acaba de tratar, y se ha usado. */
  readonly ahora: boolean;
}

export interface LineaDibujada {
  readonly id: string;
  readonly traida: boolean;
  /** Ha venido en este paso. */
  readonly nueva: boolean;
  readonly numeros: readonly Numero[];
}

const deMover = (disposicion: Disposicion): ReadonlySet<number> =>
  new Set(
    Array.from({ length: PARTICULAS }, (_, particula) =>
      CALIENTES.map((campo) => lugarDe(disposicion, particula, campo)),
    ).flat(),
  );

/** La partícula que se acaba de tratar, si el paso ha sido ese. */
export const laDeAhora = (sucesos: readonly Suceso[]): Extract<Suceso, { tipo: 'tratada' }> | null =>
  sucesos.findLast((suceso) => suceso.tipo === 'tratada') ?? null;

export function lineasDibujadas(estado: Estado, sucesos: readonly Suceso[]): readonly LineaDibujada[] {
  const { disposicion, recorrido, hechas, traidas } = estado;
  const suyos = deMover(disposicion);
  const usados = new Set(
    particulasDe(recorrido)
      .slice(0, hechas)
      .flatMap((particula) => lugares(disposicion, recorrido, particula)),
  );
  const tratada = laDeAhora(sucesos);
  const ahora = new Set(tratada === null ? [] : lugares(disposicion, recorrido, tratada.particula));
  return Array.from({ length: LINEAS }, (_, linea) => ({
    id: idDeLinea(linea),
    traida: traidas.includes(linea),
    nueva: tratada?.nuevas.includes(linea) ?? false,
    numeros: Array.from({ length: LINEA / BYTES }, (_numero, cual) => {
      const lugar = linea * LINEA + cual * BYTES;
      return { deMover: suyos.has(lugar), usado: usados.has(lugar), ahora: ahora.has(lugar) };
    }),
  }));
}

/** Qué parte de lo traído se ha usado, de cero a cien. Sin nada traído no hay parte. */
export const porCiento = (usados: number, traidos: number): number | null =>
  traidos === 0 ? null : Math.round((100 * usados) / traidos);
