/** Cómo se nombran las piezas y las cuentas dentro de una frase. */
import type { Pieza } from './puerto.ts';

export const conArticulo = ({ articulo, nombre }: Pick<Pieza, 'articulo' | 'nombre'>): string =>
  `${articulo} ${nombre}`;

/** «del suelo», «de la torre de la grúa 1». */
export const deEl = ({ articulo, nombre }: Pick<Pieza, 'articulo' | 'nombre'>): string =>
  articulo === 'el' ? `del ${nombre}` : `de la ${nombre}`;

export const mayuscula = (texto: string): string => texto.charAt(0).toUpperCase() + texto.slice(1);

export const cuantos = (cuenta: number, uno: string, varios: string): string =>
  `${cuenta} ${cuenta === 1 ? uno : varios}`;
export const productos = (cuenta: number): string => cuantos(cuenta, 'producto', 'productos');
export const piezasQueSon = (cuenta: number): string => cuantos(cuenta, 'pieza', 'piezas');
