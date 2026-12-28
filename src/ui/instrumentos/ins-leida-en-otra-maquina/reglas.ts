/** Las reglas de los dos programas se parten por donde se parte la cinta. */
import type { Tramo } from '#dominio/instrumentos/ins-leida-en-otra-maquina/maquinas.ts';

/** Con ocho bytes por renglón, cada uno empieza en un múltiplo de 8, que es lo que se mira al alinear. */
export const POR_RENGLON = 8;

export interface Parte {
  readonly renglon: number;
  /** La primera casilla del renglón que ocupa, de 0 a 7. */
  readonly desde: number;
  /** La última, incluida. */
  readonly hasta: number;
}

export function partesDe({ desde, bytes }: Pick<Tramo, 'desde' | 'bytes'>): readonly Parte[] {
  const ultimo = desde + bytes - 1;
  const primero = Math.floor(desde / POR_RENGLON);
  return Array.from({ length: Math.floor(ultimo / POR_RENGLON) - primero + 1 }, (_, i) => {
    const empieza = (primero + i) * POR_RENGLON;
    return {
      renglon: primero + i,
      desde: Math.max(desde, empieza) - empieza,
      hasta: Math.min(ultimo - empieza, POR_RENGLON - 1),
    };
  });
}

const ancho = ({ desde, hasta }: Parte): number => hasta - desde + 1;

/** En qué parte va escrito el nombre: en la más ancha, y si son iguales, en la primera. */
export const dondeSeEscribe = (partes: readonly Parte[]): number =>
  partes.reduce((mejor, parte, i) => {
    const suya = partes[mejor];
    return suya !== undefined && ancho(parte) > ancho(suya) ? i : mejor;
  }, 0);

/** El nombre de un campo de un byte es más ancho que su casilla, y el tramo que va detrás en su renglón le deja sitio. */
export const dejaSitio = (
  tramos: readonly Pick<Tramo, 'desde' | 'bytes'>[],
  { desde }: Pick<Tramo, 'desde'>,
): boolean => desde % POR_RENGLON > 0 && tramos.some((otro) => otro.bytes === 1 && otro.desde === desde - 1);
