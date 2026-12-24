/** Cuánto ocupa el rótulo de cada historia. La hoja de estilos se lo quita al dibujo, para que quepan juntos en su página. */
import type { CSSProperties } from 'react';
import { sinMarcas } from './atributos.ts';

const renglonesCon = (letras: number, palabras: readonly string[]): number => {
  let [renglones, van] = [1, 0];
  for (const { length } of palabras) {
    const conEsta = van === 0 ? length : van + 1 + length;
    if (conEsta <= letras) {
      van = conEsta;
      continue;
    }
    if (van > 0) renglones += 1;
    // Una palabra más larga que el renglón se parte y sigue en el siguiente.
    const enteros = Math.max(0, Math.ceil(length / letras) - 1);
    renglones += enteros;
    van = length - enteros * letras;
  }
  return renglones;
};

/** Las letras que han de caber en un renglón para que el texto ocupe `renglones` o menos. */
export function letrasPorRenglon(texto: string, renglones: number): number {
  const palabras = texto.split(/\s+/u).filter((palabra) => palabra !== '');
  for (let letras = 1; letras < texto.length; letras += 1) {
    if (renglonesCon(letras, palabras) <= renglones) return letras;
  }
  return texto.length;
}

type SitioDelRotulo = CSSProperties & Readonly<Record<'--en-uno' | '--en-dos' | '--en-tres', number>>;

/** Lo que piden los rótulos de dos historias, que van iguales: manda el más largo. */
export function sitioDelRotulo(rotulos: readonly string[]): SitioDelRotulo {
  const textos = rotulos.map(sinMarcas);
  const en = (renglones: number): number =>
    Math.max(0, ...textos.map((texto) => letrasPorRenglon(texto, renglones)));
  return { '--en-uno': en(1), '--en-dos': en(2), '--en-tres': en(3) };
}
