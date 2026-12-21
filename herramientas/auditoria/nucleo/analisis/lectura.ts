/** Lo que cuesta leer: letra demasiado pequeña y líneas demasiado largas. */
import { union } from '../caja.ts';
import type { Defecto } from '../defectos.ts';
import { cifra, fragmento } from '../formato.ts';
import type { Instantanea } from '../instantanea.ts';
import { agrupar, implicado, nombre } from './comun.ts';

/** ADR 0014: nada por debajo de 11 px reales en pantalla. */
export const LETRA_MINIMA = 11;
/**
 * El tamaño se deduce del alto de la línea, que el navegador redondea a 1/64 de píxel: una letra de
 * 11 px puede medir 10,98. Por debajo de esta holgura ya es más pequeña de verdad.
 */
const HOLGURA = 0.05;
/** Caracteres por línea a partir de los cuales el ojo pierde el principio de la siguiente. */
export const LINEA_MAXIMA = 80;

export function letraPequena(instantanea: Instantanea): readonly Defecto[] {
  const pequenos = instantanea.textos.filter(({ tamano }) => tamano < LETRA_MINIMA - HOLGURA);
  return agrupar(pequenos, ({ elemento }) => String(elemento)).flatMap((grupo) => {
    const menor = grupo.reduce((a, b) => (b.tamano < a.tamano ? b : a));
    return [
      {
        clase: 'letra-pequena',
        mensaje: `«${fragmento(menor.texto)}» mide ${cifra(menor.tamano)} px en pantalla (mínimo ${LETRA_MINIMA})`,
        implicados: [implicado(instantanea, menor.elemento, union(grupo.map(({ tinta }) => tinta)))],
      },
    ];
  });
}

export function lineasLargas(instantanea: Instantanea): readonly Defecto[] {
  return instantanea.lineas
    .filter(({ maximo }) => maximo > LINEA_MAXIMA)
    .map(({ elemento, maximo }) => ({
      clase: 'linea-larga',
      mensaje: `${nombre(instantanea, elemento)} tiene líneas de hasta ${maximo} caracteres (máximo ${LINEA_MAXIMA})`,
      implicados: [implicado(instantanea, elemento)],
    }));
}
