/**
 * Hasta dónde lee cada regla antes de quedarse sin salida, que puede ser más de lo que cubre. Con `1..5`, la de los números
 * con decimales lee `1.`, porque detrás del punto podría venir una cifra. Como viene otro punto, lo devuelve todo.
 */
import { PALABRAS_BLANDAS, PALABRAS_RESERVADAS, SIMBOLOS } from '#dominio/lenguaje-l/index.ts';
import type { ReglaLexica } from '#dominio/lenguaje-l/index.ts';

const CIFRAS = '[0-9][0-9_]*';
/** Por dónde puede ir uno a medio leer. */
const REAL_A_MEDIAS = new RegExp(`${CIFRAS}(?:\\.(?:${CIFRAS}(?:[eE][+-]?[0-9]*)?)?)?`, 'uy');

/** Las letras que van bien, comparadas una a una con la palabra que más dura. */
const comoAlguna = (palabras: readonly string[], texto: string, en: number): number =>
  Math.max(
    ...palabras.map((palabra) => {
      const falla = Array.from(palabra).findIndex((letra, lugar) => texto[en + lugar] !== letra);
      return falla === -1 ? palabra.length : falla;
    }),
  );

/** Cuántas letras lee una regla desde un sitio, sabiendo las que cubre. */
export function leeHasta(regla: ReglaLexica, texto: string, en: number, cubre: number): number {
  switch (regla) {
    case 'palabra-reservada':
      return comoAlguna(PALABRAS_RESERVADAS, texto, en);
    case 'palabra-blanda':
      return comoAlguna(PALABRAS_BLANDAS, texto, en);
    case 'simbolo':
      return comoAlguna(SIMBOLOS, texto, en);
    case 'real':
      REAL_A_MEDIAS.lastIndex = en;
      return REAL_A_MEDIAS.exec(texto)?.[0].length ?? 0;
    // Estas valen en cuanto empiezan, y donde se paran es donde acaba lo que cubren.
    case 'nombre':
    case 'entero':
    case 'texto':
      return cubre;
  }
}
