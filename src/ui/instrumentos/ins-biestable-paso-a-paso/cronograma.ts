/** Lo que se escribe en el cronograma y debajo del circuito. Nada de esto se dibuja aquí. */
import type { Bit, Bits } from '#dominio/circuitos/con-memoria.ts';
import type { IdPieza } from '#dominio/compartido/identificadores.ts';
import { porCambiar } from '#dominio/instrumentos/ins-biestable-paso-a-paso/lecturas.ts';
import { queGuarda } from '#dominio/instrumentos/ins-biestable-paso-a-paso/motor.ts';
import type { Configuracion, Estado } from '#dominio/instrumentos/ins-biestable-paso-a-paso/motor.ts';

/** Un renglón del cronograma: el punto del circuito que sigue, y cómo se llama. */
export interface Senal {
  readonly punto: IdPieza;
  readonly nombre: string;
}

export function senalesDe({
  circuito,
  inversores,
}: Pick<Estado, 'circuito' | 'inversores'>): readonly Senal[] {
  switch (circuito) {
    case 'anillo':
      return Array.from({ length: inversores }, (_, lugar) => ({
        punto: `c${lugar + 1}`,
        nombre: `${lugar + 1}.º`,
      }));
    case 'sr':
      return [
        { punto: 's', nombre: 'S̄' },
        { punto: 'r', nombre: 'R̄' },
        { punto: 'q', nombre: 'Q' },
        { punto: 'q-barra', nombre: 'Q̄' },
      ];
    case 'latch':
      return [
        { punto: 'd', nombre: 'D' },
        { punto: 'permiso', nombre: 'permiso' },
        { punto: 'q', nombre: 'Q' },
      ];
    case 'flanco':
      return [
        { punto: 'd', nombre: 'D' },
        { punto: 'reloj', nombre: 'reloj' },
        { punto: 'primero/q', nombre: 'primero' },
        { punto: 'segundo/q', nombre: 'Q' },
      ];
  }
}

export interface Tramo {
  readonly desde: number;
  readonly hasta: number;
}

/** Los tramos seguidos en los que una señal vale 1. */
export function tramosA1(valores: readonly (Bit | undefined)[]): readonly Tramo[] {
  const cambia = valores.flatMap((valor, paso) => (valor === (valores[paso - 1] ?? 0) ? [] : [paso]));
  return cambia.flatMap((desde, lugar) =>
    valores[desde] === 1 ? [{ desde, hasta: cambia[lugar + 1] ?? valores.length }] : [],
  );
}

/**
 * Las columnas que hacen falta para toda la historia, una por paso y la del principio. Los toques del guion ocupan su
 * paso en la tira, y en el circuito no pasa el tiempo.
 */
export const columnasDe = (pasos: number, { guion }: Pick<Configuracion, 'guion'>): number =>
  Math.max(0, pasos - guion.length) + 1;

/** Cómo va a seguir el circuito si nadie lo toca. */
export function comoSigue(estado: Estado): string {
  const cuantas = porCambiar(estado).length;
  if (cuantas > 0) return cuantas === 1 ? 'Va a cambiar una puerta.' : `Van a cambiar ${cuantas} puertas.`;
  const bit = queGuarda(estado);
  return bit === null ? 'Quieto, pero Q y Q̄ dicen lo mismo.' : `Quieto, y guarda un ${bit}.`;
}

/** Lo que hace un latch con el dato, según quien le da permiso. */
export function enQueSeQueda(
  bits: Bits,
  { permiso, prefijo }: { readonly permiso: IdPieza; readonly prefijo: string },
): string {
  const q = bits[`${prefijo}q`] ?? 0;
  if (bits[permiso] === 1) return `pasa un ${q}`;
  return bits[`${prefijo}q-barra`] === q ? 'a medias' : `guarda un ${q}`;
}
