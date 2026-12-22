/**
 * El sistema buddy sobre una lista de bloques, sin nada de la simulación.
 *
 * Los sitios se cuentan en páginas de 4 KiB. Un bloque de orden `o` mide `2 ** o` páginas y empieza en un
 * múltiplo de lo que mide, y por eso su pareja se encuentra cambiando un solo bit.
 */

export const KIB_POR_PAGINA = 4;

export interface Dueno {
  readonly letra: string;
  /** Lo que pidió, que puede ser menos de lo que mide el bloque. */
  readonly kib: number;
}

export interface Bloque {
  /** Página en la que empieza. */
  readonly inicio: number;
  readonly orden: number;
  /** `null` si está libre. */
  readonly dueno: Dueno | null;
}

export const paginasDe = (orden: number): number => 2 ** orden;

export const kibDe = (orden: number): number => paginasDe(orden) * KIB_POR_PAGINA;

/** Página en la que empieza la pareja del bloque de ese orden que empieza en `inicio`. */
export const pareja = (inicio: number, orden: number): number => inicio ^ paginasDe(orden);

/** El orden más pequeño en el que caben `kib` KiB. */
export function ordenPara(kib: number): number {
  let orden = 0;
  while (kibDe(orden) < kib) orden += 1;
  return orden;
}

/** El hueco libre más pequeño que sirva para ese orden y, entre los iguales, el que empieza antes. */
export function buscarHueco(bloques: readonly Bloque[], orden: number): Bloque | null {
  let mejor: Bloque | null = null;
  for (const bloque of bloques) {
    if (bloque.dueno !== null || bloque.orden < orden) continue;
    if (mejor === null || bloque.orden < mejor.orden) mejor = bloque;
  }
  return mejor;
}

/** Parte en dos mitades libres el bloque que empieza en `inicio`. */
export const partir = (bloques: readonly Bloque[], inicio: number): readonly Bloque[] =>
  bloques.flatMap((bloque) => {
    if (bloque.inicio !== inicio) return [bloque];
    const orden = bloque.orden - 1;
    return [
      { inicio, orden, dueno: null },
      { inicio: inicio + paginasDe(orden), orden, dueno: null },
    ];
  });

/** Junta con su pareja el bloque que empieza en `inicio`. El nuevo empieza donde empiece la primera. */
export function juntar(bloques: readonly Bloque[], inicio: number): readonly Bloque[] {
  return bloques.flatMap((bloque) => {
    const orden = bloques.find((otro) => otro.inicio === inicio)?.orden ?? bloque.orden;
    const otra = pareja(inicio, orden);
    if (bloque.inicio === Math.min(inicio, otra)) return [{ ...bloque, orden: orden + 1 }];
    return bloque.inicio === Math.max(inicio, otra) ? [] : [bloque];
  });
}

/** ¿Está libre y entera la pareja del bloque que empieza en `inicio`? */
export function puedeJuntarse(bloques: readonly Bloque[], inicio: number): boolean {
  const bloque = bloques.find((uno) => uno.inicio === inicio);
  if (bloque?.dueno !== null) return false;
  const suya = pareja(inicio, bloque.orden);
  return bloques.some(
    ({ inicio: sitio, orden, dueno }) => sitio === suya && orden === bloque.orden && dueno === null,
  );
}
