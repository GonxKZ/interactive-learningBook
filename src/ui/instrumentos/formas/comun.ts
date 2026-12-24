/** Lo que comparten todas las formas: cómo está una cosa, sus medidas y lo que reparte el banco. */
import type { CSSProperties } from 'react';
import type { IdPieza } from '#dominio/compartido/identificadores.ts';
import type { AtributosDePieza, AtributosDeRelacion } from '#ui/laboratorio/vista.ts';

/**
 * Cómo está una cosa en este paso. Cada una cambia la tinta y además el borde o la trama, así que se distinguen sin
 * color, en papel y en modo oscuro.
 *
 * - `activa`: es lo que se está tocando ahora.
 * - `usada`: entra en juego, o se acaba de mirar.
 * - `apagada`: ya no cuenta.
 * - `vacia`: aquí cabe algo y no hay nada.
 * - `mal`: aquí se incumple algo.
 */
export type Marca = 'activa' | 'usada' | 'apagada' | 'vacia' | 'mal';

export type Reparte = (id: IdPieza) => AtributosDePieza;
export type Une = (desde: IdPieza, hacia: IdPieza) => AtributosDeRelacion;

/** Estilos con variables, que es como el dibujo le dice a su hoja dónde va cada cosa. */
export type Medidas = CSSProperties & Readonly<Record<`--${string}`, number | string>>;

/** Los atributos de una pieza, o ninguno si lo que se dibuja no se toca. */
export const siSeToca = (pieza: Reparte, id: IdPieza | undefined): Partial<AtributosDePieza> =>
  id === undefined ? {} : pieza(id);

/** Cuántas letras tiene un texto, contando como una las que se escriben con dos códigos. */
export const letrasDe = (texto: string): number => Array.from(texto).length;

/** Las del texto más largo: con ellas se le da a cada caja el ancho que pide, y no cambia de un paso a otro. */
export const loMasLargo = (textos: Iterable<string>): number => Math.max(1, ...Array.from(textos, letrasDe));
