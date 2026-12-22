/**
 * Cómo junta un warp las lecturas de sus carriles cuando van a la memoria global. La memoria se mueve en
 * sectores de 32 bytes (guía de CUDA 13.5, p. 78) y cuatro sectores seguidos forman una línea de caché de
 * 128 (guía de perfilado de Nsight Compute, p. 35). La carga de un warp es una sola petición,
 * que mira todas las líneas que hagan falta y dice qué sectores quiere de cada una. Dos carriles que caen en
 * el mismo sector lo comparten.
 */

/** Lo menos que se trae de la memoria global: un sector entero. */
export const BYTES_POR_SECTOR = 32;

/** Una línea de la L1 y de la L2 son cuatro sectores. */
export const SECTORES_POR_LINEA = 4;

export const BYTES_POR_LINEA = BYTES_POR_SECTOR * SECTORES_POR_LINEA;

/** Número del sector en el que está un byte, contando desde el principio de la memoria. */
export const sectorDe = (direccion: number): number => Math.floor(direccion / BYTES_POR_SECTOR);

/** Número de la línea en la que está un sector. */
export const lineaDelSector = (sector: number): number => Math.floor(sector / SECTORES_POR_LINEA);

/** Un sector que pide el warp y los carriles que lo necesitan. */
export interface SectorPedido {
  readonly sector: number;
  readonly carriles: readonly number[];
}

/** Lo que pide el warp de una línea: sus sectores, de menor a mayor. */
export interface LineaPedida {
  readonly linea: number;
  readonly sectores: readonly SectorPedido[];
}

/**
 * Junta por líneas las direcciones que piden los carriles. Un elemento de 4, 8 o 16 bytes empieza en un
 * múltiplo de su tamaño, así que nunca se reparte entre dos sectores.
 *
 * Las líneas salen en el orden de los carriles: primero la del carril 0, después la del primer carril
 * que no cabe en ella. El orden en que las atiende la GPU no está documentado; cuántas son, sí.
 */
export function agrupar(direcciones: readonly number[]): readonly LineaPedida[] {
  const lineas = new Map<number, Map<number, number[]>>();
  direcciones.forEach((direccion, carril) => {
    const sector = sectorDe(direccion);
    const linea = lineaDelSector(sector);
    const sectores = lineas.get(linea) ?? new Map<number, number[]>();
    sectores.set(sector, [...(sectores.get(sector) ?? []), carril]);
    lineas.set(linea, sectores);
  });
  return [...lineas].map(([linea, sectores]) => ({
    linea,
    sectores: [...sectores]
      .map(([sector, carriles]) => ({ sector, carriles }))
      .sort((uno, otro) => uno.sector - otro.sector),
  }));
}

/** Los sectores distintos que toca una lectura, de menor a mayor. */
export const sectoresDe = (direcciones: readonly number[]): readonly number[] =>
  [...new Set(direcciones.map(sectorDe))].sort((uno, otro) => uno - otro);
