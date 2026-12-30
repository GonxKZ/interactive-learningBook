/**
 * De dónde sale un bloque de 64 bytes: la cuenta de cuántos hay en cada parte y lo que se mueve en cada petición.
 *
 * Los números son pequeños para que se vean todos: lotes de 8 bloques, grupos de 32 y ocho páginas por viaje al sistema.
 */
export const LOTE = 8;
export const BLOQUES_POR_GRUPO = 32;
export const PAGINAS_POR_GRUPO = 2;
export const PAGINAS_POR_VIAJE = 8;

export interface Reserva {
  /** Bloques libres en la lista de la CPU que pide. */
  readonly delante: number;
  /** Bloques libres en la caché de traslado. */
  readonly traslado: number;
  /** Bloques libres en el grupo que se está repartiendo. */
  readonly central: number;
  /** Páginas que no sirven a ningún tamaño. */
  readonly paginas: number;
}

export const PARTES = ['delante', 'traslado', 'central', 'detras', 'sistema'] as const;
export type Parte = (typeof PARTES)[number];

/** Hasta dónde llegará el próximo `malloc`. */
export function hastaDonde({ delante, traslado, central, paginas }: Reserva): Parte {
  if (delante > 0) return 'delante';
  if (traslado > 0) return 'traslado';
  if (central > 0) return 'central';
  return paginas >= PAGINAS_POR_GRUPO ? 'detras' : 'sistema';
}

/** Lo que queda después de un `malloc` de 64 bytes. */
export function pedir(reserva: Reserva): Reserva {
  switch (hastaDonde(reserva)) {
    case 'delante':
      return { ...reserva, delante: reserva.delante - 1 };
    case 'traslado':
      return pedir({ ...reserva, delante: LOTE, traslado: reserva.traslado - LOTE });
    case 'central':
      return pedir({ ...reserva, traslado: LOTE, central: reserva.central - LOTE });
    case 'detras':
      return pedir({
        ...reserva,
        central: BLOQUES_POR_GRUPO,
        paginas: reserva.paginas - PAGINAS_POR_GRUPO,
      });
    case 'sistema':
      return pedir({ ...reserva, paginas: reserva.paginas + PAGINAS_POR_VIAJE });
  }
}
