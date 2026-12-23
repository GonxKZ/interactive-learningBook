import type { Sitio } from './arbol.ts';

/** El número de cada uno es el que conoce `l_rt.c`. */
export const FALLOS = [
  'ninguno',
  'desbordamiento',
  'division-por-cero',
  'conversion-invalida',
  'presupuesto-agotado',
] as const;
export type ClaseDeFallo = (typeof FALLOS)[number];

export class Fallo extends Error {
  clase: ClaseDeFallo;
  sitio: Sitio;
  constructor(clase: ClaseDeFallo, sitio: Sitio) {
    super(`${clase} (línea ${sitio.linea}, columna ${sitio.columna})`);
    this.clase = clase;
    this.sitio = sitio;
  }
}
