/** Lo que se ve de un cambio a medias: qué cajas se dejan, en cuáles se entra y en qué orden. */
import type { Estado } from '#dominio/instrumentos/ins-maquina-de-estados-jerarquica/simulacion.ts';

export interface Turno {
  readonly que: 'sale' | 'entra';
  /** El que va ahora es el 1. */
  readonly numero: number;
}

export function turnoDe({ fase }: Pick<Estado, 'fase'>, id: string): Turno | null {
  if (fase.tipo !== 'cambia') return null;
  const [sale, entra] = [fase.salen.indexOf(id), fase.entran.indexOf(id)];
  if (sale >= 0) return { que: 'sale', numero: sale + 1 };
  return entra >= 0 ? { que: 'entra', numero: fase.salen.length + entra + 1 } : null;
}

/** Las letras de la palabra más larga que se escribe en la cola: así todos los papelitos miden lo mismo. */
export const letrasDeLaCola = ({ maquina }: Pick<Estado, 'maquina'>, eventos: readonly string[]): number =>
  Math.max(...[...eventos, ...maquina.estados.map(({ nombre }) => nombre)].map(({ length }) => length));
