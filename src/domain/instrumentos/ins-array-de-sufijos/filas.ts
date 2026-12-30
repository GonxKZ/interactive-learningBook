/** Lo que se sabe de las filas a mitad de una búsqueda, y cuál toca mirar. Es el orden de `std::ranges::equal_range`. */
import type { Orden } from './finales.ts';

/**
 * Las de arriba hasta `antes` van antes que el patrón, y desde `despues`, después. De las de `dentro` se sabe que empiezan
 * por él. Lo que queda en medio es lo que falta por mirar.
 */
export interface LoQueSeSabe {
  readonly antes: number;
  readonly despues: number;
  readonly dentro: { readonly desde: number; readonly hasta: number } | null;
}

/** Qué se busca. Primero, una cualquiera que empiece por el patrón. Con ella, la primera, y después la última. */
export type Fase = 'cualquiera' | 'primera' | 'ultima';

/** Lo que falta por mirar, de `desde` a `hasta` sin contar esta. */
export interface Tramo {
  readonly fase: Fase;
  readonly desde: number;
  readonly hasta: number;
}

export function porMirar({ antes, despues, dentro }: LoQueSeSabe): Tramo | null {
  if (dentro === null) return antes < despues ? { fase: 'cualquiera', desde: antes, hasta: despues } : null;
  if (antes < dentro.desde) return { fase: 'primera', desde: antes, hasta: dentro.desde };
  return dentro.hasta < despues ? { fase: 'ultima', desde: dentro.hasta, hasta: despues } : null;
}

export const laDeEnMedio = ({ desde, hasta }: Tramo): number => Math.floor((desde + hasta) / 2);

/** Lo que se sabe después de mirar una fila. Entre dos que empiezan por el patrón, todas empiezan por él. */
export function anotar(loDeAntes: LoQueSeSabe, fila: number, orden: Orden): LoQueSeSabe {
  const { antes, despues, dentro } = loDeAntes;
  if (orden === 'antes') return { antes: fila + 1, despues, dentro };
  if (orden === 'despues') return { antes, despues: fila, dentro };
  const { desde, hasta } = dentro ?? { desde: fila, hasta: fila + 1 };
  return { antes, despues, dentro: { desde: Math.min(desde, fila), hasta: Math.max(hasta, fila + 1) } };
}

export type Como = 'antes' | 'despues' | 'dentro' | 'pendiente';

export function comoVa({ antes, despues, dentro }: LoQueSeSabe, fila: number): Como {
  if (fila < antes) return 'antes';
  if (fila >= despues) return 'despues';
  return dentro !== null && fila >= dentro.desde && fila < dentro.hasta ? 'dentro' : 'pendiente';
}
