/** Las medidas de un plano, para la hoja de estilos. */
import type { CSSProperties } from 'react';
import { PISTA } from './geometria.ts';
import type { Plano } from './geometria.ts';

export type Medidas = CSSProperties & Readonly<Record<`--${string}`, number | string>>;

/** Lo ancho que es el dibujo en el teléfono más estrecho. Ahí ninguna letra puede bajar de 9 px. */
const EN_ESTRECHO = 236;

export function medidasDe({ ancho, alto }: Plano, estrecho = EN_ESTRECHO): Medidas {
  return {
    '--ancho': ancho * PISTA,
    '--alto': alto * PISTA,
    '--letra': Math.min(17, Math.max(13, Math.round((92 * ancho * PISTA) / estrecho) / 10)),
  };
}
