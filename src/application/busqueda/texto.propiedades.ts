import { fc, test } from '@fast-check/vitest';
import { describe, expect } from 'vitest';
import { palabrasDe, plegar, raizDe } from './texto.ts';

/**
 * Letras con y sin tilde, mayúsculas, cifras, signos y separadores: lo que trae un título real. Las últimas
 * son las que cambian de letra al pasar a mayúsculas o a minúsculas: «ß» da «SS», «ı» da «I», «İ» da «i» con
 * un punto suelto, «ſ» da «S», «ﬁ» da «FI» y «Σ» da «ς» o «σ» según dónde esté.
 */
const letra = fc.constantFrom(
  ...Array.from('aábcçdeéfghiíjklmnñoópqrstuúüvwxyzAÁBCDEÉFIÍNÑOÓUÚÜXZ0123456789ßẞıİſﬁσςΣ'),
);
const signo = fc.constantFrom(...Array.from(' -_·.,:;()¿?¡!«»"\'’/+#—'));
const texto = fc
  .array(fc.oneof({ weight: 4, arbitrary: letra }, { weight: 1, arbitrary: signo }))
  .map((trozos) => trozos.join(''));
const palabra = fc
  .array(fc.constantFrom(...Array.from('abcdefghijklmnopqrstuvwxyz')), { minLength: 1, maxLength: 14 })
  .map((letras) => letras.join(''));

/** Sin las letras que pone o quita la forma americana: «colour» y «color», «analyse» y «analyze», «licence» y «license». */
const sinLoAmericano = (forma: string): string => forma.replace(/[uszlc]/gu, '');

describe('leyes del texto', () => {
  test.prop([texto])('plegar dos veces es plegar una', (cualquiera) => {
    expect(plegar(plegar(cualquiera))).toBe(plegar(cualquiera));
  });

  test.prop([texto])('lo plegado no tiene mayúsculas ni tildes', (cualquiera) => {
    expect(plegar(cualquiera)).toBe(plegar(cualquiera).toLowerCase());
    expect(plegar(cualquiera)).not.toMatch(/\p{M}/u);
  });

  // Con «ÓÚr» falla quien dé por hecho que cada trozo está dentro de la palabra: «aaaour» acaba en «our» detrás de
  // tres letras y se compara como «aaaor», pero «our» suelto no cambia.
  test.prop([texto], { examples: [['aaaÓÚr'], ['ColourSpace'], ['LicenceFile']] })(
    'toda palabra es una tira no vacía de letras y cifras plegadas, y sus trozos seguidos son ella',
    (cualquiera) => {
      for (const { forma, partes } of palabrasDe(cualquiera)) {
        for (const tira of [forma, ...partes]) {
          expect(tira).toMatch(/^[\p{L}\p{N}]+$/u);
          expect(plegar(tira)).toBe(tira);
        }
        if (partes.length > 0) expect(sinLoAmericano(partes.join(''))).toBe(sinLoAmericano(forma));
      }
    },
  );

  test.prop([texto])('las palabras salen en orden y sin pisarse', (cualquiera) => {
    let anterior = 0;
    for (const { inicio, fin } of palabrasDe(cualquiera)) {
      expect(inicio).toBeGreaterThanOrEqual(anterior);
      expect(fin).toBeGreaterThan(inicio);
      anterior = fin;
    }
    expect(anterior).toBeLessThanOrEqual(cualquiera.length);
  });

  // El primer ejemplo es el que encontró el fallo: «BELADY'S» se buscaba como «beladys».
  test.prop([texto], { examples: [["a's"], ["Belady's anomaly"], ['Weiß’s'], ['ı'], ['ς'], ['οδός']] })(
    'las mayúsculas no cambian qué palabras hay',
    (cualquiera) => {
      const formas = (de: string): readonly string[] => palabrasDe(de).map(({ forma }) => forma);
      expect(formas(cualquiera.toUpperCase())).toEqual(formas(cualquiera.toLowerCase()));
    },
  );

  test.prop([palabra])('la raíz es el principio de la palabra y nunca baja de tres letras', (una) => {
    const raiz = raizDe(una);
    expect(una.startsWith(raiz)).toBe(true);
    expect(raiz.length).toBeGreaterThanOrEqual(Math.min(3, una.length));
  });

  test.prop([palabra.filter((una) => una.length >= 2)])(
    'el plural con «s» de una palabra de tres letras o más acabada en «a» comparte su raíz',
    (una) => {
      const singular = `${una}a`;
      expect(raizDe(`${singular}s`)).toBe(raizDe(singular));
    },
  );
});
