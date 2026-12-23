/**
 * La memoria física del instrumento: una fila de marcos agrupados en bloques. Un bloque libre entero es
 * lo que necesita una página enorme.
 *
 * Los bloques son de 16 marcos para que se vean. En x86-64, con páginas de 2 MiB, son de 512.
 */

export const MARCOS_POR_BLOQUE = 16;

/** Quién ocupa un marco. `null` es un marco libre. */
export type Ocupante =
  /** Una página de otro proceso. Se puede mover de sitio. */
  | { readonly de: 'otro'; readonly n: number }
  /** Memoria del sistema operativo. No se mueve, y recuerda en qué marco nació para poder comprobarlo. */
  | { readonly de: 'sistema'; readonly n: number; readonly nacio: number }
  /** Una página del proceso que miramos. */
  | { readonly de: 'tuya'; readonly region: number; readonly pagina: number };

export type Marcos = readonly (Ocupante | null)[];

/** `m`: página de otro proceso; `f`: del sistema, fija; `.`: marco libre. Los espacios separan los bloques. */
export function leerMarcos(texto: string): Marcos {
  const cuenta = { otro: 0, sistema: 0 };
  return Array.from(texto.replaceAll(' ', ''), (letra, nacio) => {
    if (letra === 'm') return { de: 'otro', n: (cuenta.otro += 1) };
    if (letra === 'f') return { de: 'sistema', n: (cuenta.sistema += 1), nacio };
    return null;
  });
}

const LETRAS = { otro: 'm', sistema: 'f', tuya: 't' };

/** La operación contraria: un bloque por palabra. Las páginas del proceso que miramos salen con una `t`. */
export function dibujarMarcos(marcos: Marcos): string {
  const letras = marcos.map((ocupante) => (ocupante === null ? '.' : LETRAS[ocupante.de]));
  return bloquesDe(marcos)
    .map((bloque) => letras.slice(bloque * MARCOS_POR_BLOQUE, (bloque + 1) * MARCOS_POR_BLOQUE).join(''))
    .join(' ');
}

export const bloqueDe = (marco: number): number => Math.floor(marco / MARCOS_POR_BLOQUE);

const bloquesDe = (marcos: Marcos): readonly number[] =>
  Array.from({ length: Math.ceil(marcos.length / MARCOS_POR_BLOQUE) }, (_, bloque) => bloque);

export const marcosLibres = (marcos: Marcos): number => marcos.filter((ocupante) => ocupante === null).length;

/** Los bloques en los que cabe una página enorme: enteros, libres y sin reservar. */
export function bloquesLibres(marcos: Marcos, reservados: readonly number[]): readonly number[] {
  return bloquesDe(marcos).filter(
    (bloque) =>
      !reservados.includes(bloque) &&
      marcos
        .slice(bloque * MARCOS_POR_BLOQUE, (bloque + 1) * MARCOS_POR_BLOQUE)
        .every((ocupante) => ocupante === null),
  );
}

export const primerBloqueLibre = (marcos: Marcos, reservados: readonly number[]): number | null =>
  bloquesLibres(marcos, reservados)[0] ?? null;

/** Cuántos marcos tiene el mayor hueco libre, potencia de dos y en su múltiplo, en el que está este marco. */
function huecoDe(marcos: Marcos, marco: number): number {
  let mide = 1;
  while (mide < MARCOS_POR_BLOQUE) {
    const inicio = Math.floor(marco / (mide * 2)) * mide * 2;
    if (marcos.slice(inicio, inicio + mide * 2).some((ocupante) => ocupante !== null)) break;
    mide *= 2;
  }
  return mide;
}

/**
 * El marco para una página pequeña: del hueco más pequeño que haya, como en un sistema buddy, para no romper un
 * bloque entero mientras quede otro empezado. Entre huecos iguales, el primero.
 */
export function marcoParaUnaPequena(marcos: Marcos, reservados: readonly number[]): number | null {
  let elegido: { readonly marco: number; readonly mide: number } | null = null;
  for (const [marco, ocupante] of marcos.entries()) {
    if (ocupante !== null || reservados.includes(bloqueDe(marco))) continue;
    const mide = huecoDe(marcos, marco);
    if (elegido === null || mide < elegido.mide) elegido = { marco, mide };
  }
  return elegido?.marco ?? null;
}

export interface Movimiento {
  readonly de: number;
  readonly a: number;
}

/**
 * El siguiente paso de la compactación, como la cuenta la documentación de Linux: una búsqueda sube desde el
 * principio en busca de páginas que se puedan mover y otra baja desde el final en busca de marcos libres.
 * `null` cuando se cruzan.
 */
export function siguienteMovimiento(
  marcos: Marcos,
  reservados: readonly number[],
  enormes: readonly number[],
): Movimiento | null {
  const de = marcos.findIndex(
    (ocupante, marco) =>
      ocupante !== null &&
      ocupante.de !== 'sistema' &&
      !reservados.includes(bloqueDe(marco)) &&
      !enormes.includes(bloqueDe(marco)),
  );
  const a = marcos.findLastIndex(
    (ocupante, marco) => ocupante === null && !reservados.includes(bloqueDe(marco)),
  );
  return de === -1 || a <= de ? null : { de, a };
}
