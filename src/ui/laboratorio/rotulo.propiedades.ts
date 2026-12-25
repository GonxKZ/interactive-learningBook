import { fc, test } from '@fast-check/vitest';
import { describe, expect } from 'vitest';
import { anchoPara } from './rotulo.ts';

const palabra = fc.stringMatching(/^[a-zñA-Z.]{1,20}$/u);
const texto = fc.array(palabra, { minLength: 1, maxLength: 8 }).map((palabras) => palabras.join(' '));

/** Los renglones que hace el navegador en ese ancho: en cada uno pone todas las palabras que caben. */
function renglones(frase: string, ancho: number): number {
  const palabras = frase.split(' ');
  let cuantos = 0;
  while (palabras.length > 0) {
    let caben = palabras.length;
    while (caben > 1 && anchoPara(palabras.slice(0, caben).join(' '), 1) > ancho) caben -= 1;
    palabras.splice(0, caben);
    cuantos += 1;
  }
  return cuantos;
}

describe('el ancho que pide un rótulo', () => {
  test.prop([texto, fc.integer({ min: 1, max: 4 })])(
    'en él caben los renglones que se piden, si ninguna palabra es más ancha',
    (frase, pide) => {
      const ancho = anchoPara(frase, pide);
      fc.pre(frase.split(' ').every((una) => anchoPara(una, 1) <= ancho));
      expect(renglones(frase, ancho + 0.02)).toBeLessThanOrEqual(pide);
    },
  );

  test.prop([texto, fc.integer({ min: 1, max: 3 })])(
    'con más renglones no hace falta más ancho',
    (frase, pide) => {
      expect(anchoPara(frase, pide + 1)).toBeLessThanOrEqual(anchoPara(frase, pide));
    },
  );
});
