import { fc, test } from '@fast-check/vitest';
import { describe, expect } from 'vitest';
import { letrasPorRenglon } from './rotulo.ts';

const palabra = fc.stringMatching(/^[a-zñ]{1,20}$/u);
const texto = fc.array(palabra, { minLength: 1, maxLength: 8 }).map((palabras) => palabras.join(' '));

/** Los renglones que hace el navegador con ese sitio, contados letra a letra. */
function renglones(frase: string, letras: number): number {
  let [resto, cuantos] = [frase, 0];
  while (resto !== '') {
    cuantos += 1;
    const corte = resto.length <= letras ? resto.length : resto.lastIndexOf(' ', letras);
    resto = resto.slice(corte > 0 ? corte : letras).trimStart();
  }
  return cuantos;
}

describe('las letras que han de caber en un renglón', () => {
  test.prop([texto, fc.integer({ min: 1, max: 4 })])(
    'con ellas salen los renglones que se piden, y con una menos, no',
    (frase, pide) => {
      const letras = letrasPorRenglon(frase, pide);
      expect(renglones(frase, letras)).toBeLessThanOrEqual(pide);
      if (letras > 1) expect(renglones(frase, letras - 1)).toBeGreaterThan(pide);
    },
  );
});
