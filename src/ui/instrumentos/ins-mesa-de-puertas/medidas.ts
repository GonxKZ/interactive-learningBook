/** Las medidas de un plano, para la hoja de estilos. */
import type { CSSProperties } from 'react';
import { PISTA } from './geometria.ts';
import type { Plano } from './geometria.ts';

export type Medidas = CSSProperties & Readonly<Record<`--${string}`, number | string>>;

/** Lo que tiene que medir en pantalla la letra más pequeña. */
const EN_PANTALLA = 11;
/** Lo ancho que es el dibujo en un teléfono pequeño y en uno corriente. */
const [PEQUENO, CORRIENTE] = [236, 300];
/** Más grande ya no cabría en los letreros. */
const LA_MAYOR = 18.5;

/**
 * El tamaño del dibujo y el de su letra. La letra crece con el tablero para que quepa entero en el teléfono más pequeño.
 * Si ni así cabe, se ajusta a uno corriente, y en el pequeño se desliza.
 */
export function medidasDe({ ancho, alto }: Plano, pequeno = PEQUENO): Medidas {
  const unidades = ancho * PISTA;
  const paraCaber = (EN_PANTALLA * unidades) / pequeno;
  const letra =
    paraCaber <= LA_MAYOR
      ? Math.max(13, paraCaber)
      : Math.min(LA_MAYOR, Math.max(17, (EN_PANTALLA * unidades) / CORRIENTE));
  return { '--ancho': unidades, '--alto': alto * PISTA, '--letra': Math.ceil(letra * 10) / 10 };
}
