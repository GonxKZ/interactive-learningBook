/** Las palabras que comparten el motor, las piezas y el dibujo. */
import type { Estructura, Tramo } from './estructuras.ts';

/** «a, b y c». */
export const enumerar = (cosas: readonly string[]): string =>
  cosas.length < 2 ? cosas.join('') : `${cosas.slice(0, -1).join(', ')} y ${cosas.at(-1) ?? ''}`;

/** El lector cuenta desde el uno. */
export const ordinal = (sitio: number): string => `${sitio}.º`;

export const escribirTramo = ({ de, hasta }: Tramo): string =>
  hasta - de === 1 ? `el ${ordinal(hasta)}` : `del ${ordinal(de + 1)} al ${ordinal(hasta)}`;

export const EN_TEXTO: Readonly<Record<Estructura, string>> = {
  lista: 'la lista',
  totales: 'los totales',
  fenwick: 'el árbol de Fenwick',
  segmentos: 'el de segmentos',
  dispersa: 'la tabla dispersa',
};

export const NOMBRES: Readonly<Record<Estructura, string>> = {
  lista: 'La lista',
  totales: 'Los totales',
  fenwick: 'Fenwick',
  segmentos: 'Segmentos',
  dispersa: 'Tabla dispersa',
};
